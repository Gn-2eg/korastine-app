import assert from "node:assert/strict";import {chromium,webkit,devices} from "playwright";import {createServer} from "node:http";import fs from "node:fs/promises";import path from "node:path";
const root=process.cwd(),server=createServer(async(req,res)=>{try{const u=new URL(req.url,"http://localhost");let p=path.resolve(root,"."+u.pathname);if(u.pathname.endsWith("/"))p=path.join(p,"index.html");if(!p.startsWith(root+path.sep))throw Error();const types={".js":"application/javascript",".html":"text/html",".css":"text/css",".svg":"image/svg+xml",".png":"image/png"};const content=await fs.readFile(p);res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream","Cache-Control":"no-store"});res.end(content)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(8768,"127.0.0.1",r));

try{for(const [engine,name,opts] of [[chromium,"chromium",{}],[webkit,"webkit",devices["iPhone 13"]]]){
 const b=await engine.launch();try{
 const c=await b.newContext({...opts,serviceWorkers:"block",timezoneId:"Africa/Cairo"}),p=await c.newPage(),errors=[];let saves=0,pick=null,fail=false;
 const now=Date.now(),key="international:eng.1:123",fixture={fixture_key:key,competition:"eng.1",home_name:"QA Home",away_name:"QA Away",kickoff:new Date(now+3600000).toISOString(),lock_at:new Date(now+3600000).toISOString(),observed_at:new Date(now).toISOString(),status:"upcoming",home_goals:null,away_goals:null,confirmed_final:false};
 p.on("pageerror",e=>errors.push(e.message));
 await p.addInitScript(()=>{sessionStorage.setItem("ks_account_session_v1",JSON.stringify({token:"synthetic-prediction-token",expires:Date.now()+3600000}));localStorage.setItem("ks_pred_v1",JSON.stringify({name:"guest QA",preds:{}}))});
 await p.route("https://snzbpzsuezieumkgjhyq.supabase.co/**",async r=>{
 const u=new URL(r.request().url()),headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"GET,POST,OPTIONS"};
 const send=(status,json)=>r.fulfill({status,headers,contentType:"application/json",body:JSON.stringify(json)});
 if(r.request().method()==="OPTIONS")return r.fulfill({status:204,headers});
 if(r.request().headers().authorization!=="Bearer synthetic-prediction-token")return send(401,{error:"auth"});
 if(u.pathname.endsWith("/korastine_prediction_fixtures"))return send(200,[fixture]);
 if(u.pathname.endsWith("/korastine_account_predictions"))return send(200,pick?[pick]:[]);
 if(u.pathname.endsWith("/profiles"))return send(200,[{display_name:"QA account",xp:7}]);
 if(u.pathname.endsWith("/korastine_account_leaderboard"))return send(200,{top:[{rank:1,name:"QA leader",xp:12,me:false}],me:null,total:1});
 if(u.pathname.endsWith("/korastine_favorites"))return send(200,[]);
 if(u.pathname.endsWith("/korastine_save_account_pick")){const v=r.request().postDataJSON();saves++;assert.equal(v.p_key,key);assert.deepEqual(Object.keys(v).sort(),["p_away","p_home","p_key","p_outcome"]);if(fail)return send(400,{message:"closed"});pick={fixture_key:key,outcome:v.p_outcome,home_score:v.p_home,away_score:v.p_away,points:0,settled_at:null};return r.fulfill({status:204,headers})}
 return send(501,{error:"not connected"});
 });
 await p.route("**/*",async r=>{const u=new URL(r.request().url());if(u.protocol==="https:"&&u.hostname!=="snzbpzsuezieumkgjhyq.supabase.co")return r.abort();return r.fallback()});
 await p.goto("http://127.0.0.1:8768/#/predict",{waitUntil:"domcontentloaded"});
 await p.getByText("QA account",{exact:true}).waitFor({timeout:20000});
 await p.getByText("QA leader",{exact:true}).waitFor();
 const card=p.locator("#predictRoot .pdc").first();
 await card.getByRole("button",{name:"تعادل",exact:true}).click();
 await card.getByRole("button",{name:"ثبّت توقعي",exact:true}).click();
 await p.getByText("تم حفظ توقعك على السيرفر.",{exact:true}).waitFor();assert.equal(saves,1);assert.equal(pick.outcome,"draw");
 await card.getByLabel("أهداف QA Home").fill("2");await card.getByLabel("أهداف QA Away").fill("1");
 fail=true;await card.getByRole("button",{name:"ثبّت توقعي",exact:true}).click();
 await p.getByText("تعذر حفظ التوقع.",{exact:false}).waitFor();assert.equal(pick.outcome,"draw");
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem("ks_pred_v1")).name),"guest QA");
 assert.equal(await p.evaluate(()=>Object.values(localStorage).some(v=>v.includes("synthetic-prediction-token"))),false);
 assert.deepEqual(errors,[]);console.log("ACCOUNT_PREDICTION_BROWSER_PASS",name);
 }finally{await b.close()}
}}finally{await new Promise(r=>server.close(r))}
