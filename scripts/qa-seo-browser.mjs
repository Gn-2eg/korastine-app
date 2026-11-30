import {chromium} from "playwright";
import {createServer} from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
const root=path.resolve(".");
const types={".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".xml":"application/xml",".json":"application/json"};
const server=createServer(async(req,res)=>{
 try{
   const url=new URL(req.url,"http://localhost");
   let file=path.resolve(root,"."+decodeURIComponent(url.pathname));
   assert.ok(file===root||file.startsWith(root+path.sep));
   if(url.pathname.endsWith("/"))file=path.join(file,"index.html");
   const content=await fs.readFile(file);
   res.writeHead(200,{"Content-Type":types[path.extname(file)]||"application/octet-stream"});res.end(content);
 }catch{res.writeHead(404);res.end("Not found")}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
   const context=await browser.newContext({viewport,javaScriptEnabled:false,serviceWorkers:"block"});
   await context.route("**/*",route=>route.request().url().startsWith(origin+"/")?route.continue():route.abort());
   const page=await context.newPage();
   assert.equal((await page.goto(origin+"/")).status(),200);
   assert.equal(await page.locator('footer a[href="about/"]').count(),1);
   const homeSchema=JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
   const org=homeSchema["@graph"].find(x=>x["@type"]==="Organization");
   const person=homeSchema["@graph"].find(x=>x["@id"]===org.founder["@id"]);
   assert.equal(person.name,"جورج نبيل");
   assert.equal((await page.goto(origin+"/about/")).status(),200);
   assert.ok(await page.getByText("م / جورج نبيل",{exact:true}).isVisible());
   assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"),"https://korastine.de5.net/about/");
   await page.goto(origin+"/");
   const schedule=page.locator('#ksSeoSchedule[href="scores/"]');
   assert.ok(await schedule.isVisible(),"schedule link not visible");
   await schedule.click();
   console.log("SEO_HOME_LINK_PASS",viewport.width);
   assert.match(page.url(),/\/scores\/$/);
   assert.ok(await page.locator("h1").isVisible());
   await page.locator('main a[href^="/scores/2"]').first().click();
   assert.ok(await page.locator("h1").isVisible());
   await page.locator('main a[href^="/matches/"]').first().click();
   assert.match(page.url(),/\/matches\/[a-f0-9]{24}\/$/);
   assert.ok(await page.locator("h1").isVisible());
   assert.ok(await page.locator("article").isVisible());
   assert.ok(await page.locator('link[rel="canonical"]').getAttribute("href"));
   const dimensions=await page.locator("body").boundingBox();
   assert.ok(dimensions.width<=viewport.width,"horizontal overflow");
   await context.close();
 }
 console.log("SEO_BROWSER_PASS mobile and desktop with JavaScript disabled");
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
