import fs from "node:fs";
import assert from "node:assert/strict";
import {chromium,webkit} from "playwright";
const js=fs.readFileSync("app.js","utf8"),css=fs.readFileSync("app.css","utf8");
function extract(start,end){const a=js.indexOf(start),b=js.indexOf(end,a+start.length);assert.ok(a>=0&&b>a,start);return js.slice(a,b)}
// The real league parser and renderer, without loading unrelated app screens.
const parser=extract("function re(e)","function ar2(e)");
const render=extract("function O(e,n,t)","var KSVisibleLogoBudget")+extract("function ce(e)","var KSCompDay")+extract("function KSCompExtra(host,data,tab)","var KSProviderCache");
const payloads={};
for(const league of ["tur.1","eng.1","esp.1"]){
 const res=await fetch("https://site.web.api.espn.com/apis/site/v2/sports/soccer/"+league+"/statistics",{signal:AbortSignal.timeout(20000)});
 assert.equal(res.status,200,league);
 const raw=await res.json();
 const parse=new Function("ee","M","KSWRAP","n","ne","oe",parser+";return re")(async()=>raw,{s:{}},(_,f)=>f,{team:v=>v},()=>null,()=>null);
 const data=await parse(league);
 for(const key of ["goals","assists"]){
   assert.ok(data[key].length>0,league+" "+key+" empty");
   assert.ok(data[key].every(p=>p.name&&p.value!==null&&p.value!==undefined&&p.value!==""&&Number.isFinite(Number(p.value))&&Number(p.value)>=0),league+" "+key+" missing values");
 }
 payloads[league]={...data,season:"موسم 2026-27"};
 console.log("SOURCE_LEADER_COUNTS_PASS",league,data.goals.length,data.assists.length);
}
const sample={goals:[{name:"A very long player name",team:"A very long football club name",value:12},{name:"Second player",team:"Other club",value:0},{name:"Unknown count",team:"Club",value:null}],assists:[{name:"A very long player name",team:"A very long football club name",value:7}]};
for(const [engine,name,widths] of [[chromium,"chromium",[320,390,430,1280]],[webkit,"webkit",[320,390,430]]]){
 const browser=await engine.launch();
 try{
  for(const width of widths)for(const theme of ["dark","light"]){
   const page=await browser.newPage({viewport:{width,height:844}});
   await page.setContent('<html dir="rtl" data-theme="'+theme+'"><body><div class="dash-ov"><div class="dash"><div class="dash-body" id="body"></div></div></div></body></html>');
   await page.addStyleTag({content:css});
   for(const [league,data] of Object.entries({...payloads,sample})){
    for(const tab of ["scorers","assists"]){
     const result=await page.evaluate(({render,data,tab})=>{
      const host=document.getElementById("body");host.replaceChildren();
      new Function("A",render+";return KSCompExtra")((url,cls)=>{const img=document.createElement("img");img.className=cls;return img})(host,data,tab);
      const t=host.querySelector(".dash-scorers"),headers=[...t.querySelectorAll("th")],rows=[...t.querySelectorAll("tbody tr")],r=t.getBoundingClientRect(),b=host.getBoundingClientRect();
      const vis=el=>getComputedStyle(el).display!=="none"&&el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0;
      return {headers:headers.map(x=>x.textContent),visible:headers.every(vis)&&rows.every(row=>[...row.cells].every(vis)),values:rows.map(row=>row.cells[3].textContent),fits:r.left>=b.left-1&&r.right<=b.right+1,overflow:host.scrollWidth>host.clientWidth+1};
     },{render,data,tab});
     const rows=tab==="scorers"?data.goals:data.assists;
     assert.equal(result.headers[3],tab==="scorers"?"أهداف":"تمريرات حاسمة");
     assert.deepEqual(result.values,rows.map(x=>x.value==null?"—":String(Math.round(Number(x.value)))));
     assert.ok(result.visible&&result.fits&&!result.overflow,JSON.stringify({name,width,theme,league,tab,result}));
    }
   }
   // The previous compact standings behavior must remain unchanged.
   const hidden=await page.evaluate(()=>{const host=document.getElementById("body");host.innerHTML='<table class="dash-table"><tr>'+Array.from({length:8},(_,i)=>'<td>'+i+'</td>').join("")+'</tr></table>';return getComputedStyle(host.querySelector("td:nth-child(4)")).display==="none"});
   assert.equal(hidden,width<=520);
   await page.close();console.log("LEADER_COLUMNS_BROWSER_PASS",name,width,theme);
  }
 }finally{await browser.close()}
}
const index=fs.readFileSync("index.html","utf8"),sw=fs.readFileSync("sw.js","utf8");
assert.ok(index.includes("app.css?v=191")&&sw.includes("app.css?v=191")&&sw.includes("integrated-release-250-leader-numbers"));
console.log("LEADER_COLUMNS_AND_CACHE_VERSION_PASS");
