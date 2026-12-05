import assert from "node:assert/strict";import {chromium,webkit,devices} from "playwright";import {createServer} from "node:http";import fs from "node:fs/promises";import path from "node:path";
const root=process.cwd(),server=createServer(async(req,res)=>{try{const u=new URL(req.url,"http://localhost");let p=path.resolve(root,"."+u.pathname);if(u.pathname.endsWith("/"))p=path.join(p,"index.html");if(!p.startsWith(root+path.sep))throw Error();const types={".js":"application/javascript",".html":"text/html",".css":"text/css",".svg":"image/svg+xml",".png":"image/png"};const content=await fs.readFile(p);res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream","Cache-Control":"no-store"});res.end(content)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(8767,"127.0.0.1",r));
try{for(const [engine,name,opts] of [[chromium,"chromium",{}],[webkit,"webkit",devices["iPhone 13"]]]){
 const b=await engine.launch();try{
 const c=await b.newContext({...opts,serviceWorkers:"block"}),p=await c.newPage(),errors=[];let role="fan",reads=0;
 p.on("pageerror",e=>errors.push(e.message));
 await p.route("https://snzbpzsuezieumkgjhyq.supabase.co/**",async r=>{
 const u=new URL(r.request().url()),headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"GET,POST,OPTIONS"};
 if(r.request().method()==="OPTIONS")return r.fulfill({status:204,headers});
 const send=(status,json)=>r.fulfill({status,headers,contentType:"application/json",body:JSON.stringify(json)});
 if(u.pathname==="/auth/v1/token")return send(200,{access_token:"synthetic-qa-token"});
 if(u.pathname.endsWith("/session"))return role==="admin"?send(200,{capabilities:{},user:{role:"admin"}}):send(403,{error:"denied"});
 reads++;
 assert.equal(r.request().headers().authorization,"Bearer synthetic-qa-token");
 if(u.pathname.endsWith("/guardian/status"))return send(200,{lastScan:"2026-12-04T20:00:00Z",heartbeat:"healthy",counts:{critical:0,error:0,warning:2},ingestLagSeconds:10});
 if(u.pathname.endsWith("/guardian/coverage"))return send(200,{calendarDays:61,identityMatched:193,identityExpected:193,independentPayloads:39});
 if(u.pathname.endsWith("/guardian/incidents"))return send(200,{rows:[{incident_id:"KS-QA-EXAMPLE",message:"QA only",severity:"warning",status:"open",occurrences:1}]});
 return send(501,{error:"not connected"});
 });
 await p.goto("http://127.0.0.1:8767/admin/#/guardian360",{waitUntil:"domcontentloaded"});
 await p.locator('input[type=email]').waitFor();assert.equal(reads,0);
 async function login(){await p.locator('input[type=email]').fill("qa@example.invalid");await p.locator('button[type=submit]').click();await p.locator('input[type=password]').fill("synthetic");await p.locator('button[type=submit]').click()}
 await login();await p.getByText("تعذر الدخول أو الحساب ليس مشرفًا",{exact:true}).waitFor();assert.equal(reads,0);
 role="admin";await login();await p.getByText("KS-QA-EXAMPLE",{exact:true}).waitFor();assert.equal(reads,3);
 assert.equal(await p.evaluate(()=>Object.values(localStorage).some(v=>v.includes("synthetic-qa-token"))),false);
 await p.getByText("إنهاء جلسة الإدارة",{exact:true}).click();await p.locator('input[type=email]').waitFor();assert.equal(await p.getByText("KS-QA-EXAMPLE",{exact:true}).count(),0);
 assert.deepEqual(errors,[]);console.log("ADMIN_BROWSER_PASS",name);
 }finally{await b.close()}
}}finally{await new Promise(r=>server.close(r))}
