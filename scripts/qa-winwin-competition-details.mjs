import fs from "node:fs/promises";
import assert from "node:assert/strict";
import {parseWinwinState} from "./winwin-enrichment.mjs";
import {publicMatchSummary,describeSection} from "./winwin-public-details.mjs";
const origin="https://www.winwin.com";
const map=JSON.parse(await fs.readFile(new URL("./data/winwin-competition-map.json",import.meta.url),"utf8"));
const canonical=[...(await fs.readFile("live.js","utf8")).split("],o=")[0].matchAll(/\{id:"([^"]+)"[^}]*name:"([^"]+)"/g)].map(x=>x[1]);
assert.equal(map.competitions.length,37);
assert.deepEqual(map.competitions.map(x=>x.competition).sort(),canonical.sort());
assert.equal(new Set(map.competitions.filter(x=>x.path).map(x=>x.path)).size,36);
const selected=["egy","eng.1","esp.1","ita.coppa_italia","caf.confed","uefa.champions","ksa.1"];
let blocked=false,last=0;
async function read(path){
 if(blocked)throw Error("source refused");
 const u=new URL(path,origin);assert.equal(u.origin,origin);assert.ok(!u.username&&!u.password);
 await new Promise(r=>setTimeout(r,Math.max(0,1800-(Date.now()-last))));
 last=Date.now();
 const r=await fetch(u,{signal:AbortSignal.timeout(18000),redirect:"error"});
 if([401,403,429].includes(r.status))blocked=true;
 if(!r.ok)throw Error("HTTP "+r.status);
 const html=await r.text();assert.ok(Buffer.byteLength(html)<=5_000_000);return html;
}
function paths(html,state,kind){
 const p=new Map(),re=kind==="match"?/^\/كرة-قدم\/مباراة\/[^/]+\/?$/:/^\/كرة-قدم\/الدوريات\/[^/]+\/المباريات-والنتائج\/?$/;
 function add(url,meta={}){
  if(typeof url!=="string")return;
  try{const u=new URL(url.replaceAll("&amp;","&"),origin),d=decodeURIComponent(u.pathname);if(u.origin===origin&&!u.search&&!u.hash&&re.test(d)&&!p.has(u.pathname))p.set(u.pathname,meta)}catch{}
 }
 for(const a of html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi))add(a[1]);
 const seen=new Set();
 function walk(x,depth=0){
  if(!x||typeof x!=="object"||depth>16||seen.size>40000||seen.has(x))return;
  seen.add(x);
  if(!Array.isArray(x))for(const [k,v] of Object.entries(x))if(typeof v==="string"&&/link|url|href|path/i.test(k))add(v,{status:k==="nextMatchUrl"?"upcoming":x.status,leagueId:x.league?.id,league:x.league?.name,home:x.team1?.name,away:x.team2?.name,date:x.date??x.startDate});
  for(const v of Object.values(x))walk(v,depth+1);
 }
 walk(state);return [...p].map(([path,meta])=>({path,...meta}));
}
function matchFrom(state,path){
 const a=Object.entries(state).filter(([k,v])=>/^api-https---www-winwin-com-api-matches-\d+-v-01$/.test(k)&&v&&String(v.id)===k.match(/matches-(\d+)/)[1]&&typeof v.link==="string"&&new URL(v.link,origin).pathname===path);
 return a.length===1?a[0][1]:null;
}
const reports=[];
for(const comp of selected){
 if(blocked)break;
 const row=map.competitions.find(x=>x.competition===comp),report={comp,path:row.path,samples:[]};reports.push(report);
 try{
  const html=await read(row.path),s=parseWinwinState(html);
  report.state=Object.entries(s).filter(([k])=>/league|competition/i.test(k)).map(([k,v])=>({key:k.slice(0,160),fields:Array.isArray(v)?v.length:Object.keys(v??{}).slice(0,24),id:v?.id,name:v?.name})).slice(0,20);
  function resultShapes(st){return Object.entries(st).filter(([k])=>/league-results|subpage-navigation/.test(k)).map(([k,v])=>({key:k,results:describeSection(v?.results),resultsList:describeSection(v?.resultsList),firstResults:Array.isArray(v?.results)?v.results.slice(0,1):v?.results&&Object.fromEntries(Object.entries(v.results).slice(0,3)),firstList:Array.isArray(v?.resultsList)?v.resultsList.slice(0,1):v?.resultsList&&Object.fromEntries(Object.entries(v.resultsList).slice(0,3)),item:v?.item&&{id:v.item.id,name:v.item.name},routes:v?.routes}));}
  console.log("LEAGUE_RESULT_SHAPES",comp,JSON.stringify(resultShapes(s).map(({firstResults,firstList,...rest})=>rest)).slice(0,5000));
  const sub=paths(html,s,"results").find(x=>decodeURIComponent(x.path).replace(/\/$/,"")===row.path+"/المباريات-والنتائج");
  const candidate=new Map(paths(html,s,"match").map(x=>[x.path,x]));
  if(sub){try{const h=await read(sub.path),st=parseWinwinState(h);console.log("LEAGUE_SUBPAGE_SHAPES",comp,JSON.stringify(Object.entries(st).filter(([k])=>/match|fixture|league/i.test(k)).map(([key,v])=>({key,shape:describeSection(v)}))).slice(0,10000));for(const x of paths(h,st,"match"))if(!candidate.has(x.path)||x.status==="ended")candidate.set(x.path,x)}catch(e){report.resultsError=e.message}}
  const list=[...candidate.values()];report.discovered=list.length;report.discoveryStates=list.reduce((a,x)=>(a[x.status??"unknown"]=(a[x.status??"unknown"]??0)+1,a),{});report.resultsPage=!!sub;
  const priority=x=>x.status==="ended"?0:x.status==="upcoming"?3:1;
  const candidates=list.sort((a,b)=>priority(a)-priority(b));
  for(const x of candidates.slice(0,2)){
   if(blocked)break;
   try{const state=parseWinwinState(await read(x.path)),m=matchFrom(state,x.path);if(!m)throw Error("match identity unresolved");const detail=publicMatchSummary(state,m.id);
   const expectedLeague=Number(report.state.find(x=>/subpage-navigation/.test(x.key))?.key.match(/-id-(\d+)-v-01$/)?.[1]);if(!expectedLeague||Number(m.league?.id)!==expectedLeague)throw Error("Competition mismatch");const f=detail?.sections??{};report.samples.push({id:m.id,path:x.path,league:m.league?.name,leagueId:m.league?.id,status:m.status,home:m.team1?.name,away:m.team2?.name,date:m.date,clock:m.kickoffTime,hs:m.team1Score,as:m.team2Score,verified:!!detail,sections:Object.fromEntries(Object.entries(f).map(([k,v])=>[k,describeSection(v)])),players:f.matchExtraDetails?.playerStats?.length??0});}catch(e){report.samples.push({path:x.path,error:e.message})}
  }
 }catch(e){report.error=e.message}
 console.log("COMPETITION_DETAIL",JSON.stringify(report));
}
const summary={reviewed:reports.length,pages:reports.filter(r=>!r.error).length,discovered:reports.reduce((n,r)=>n+(r.discovered??0),0),samples:reports.flatMap(r=>r.samples).length,verified:reports.flatMap(r=>r.samples).filter(x=>x.verified).length,ended:reports.flatMap(r=>r.samples).filter(x=>x.verified&&x.status==="ended").length,blocked};
console.log("COMPETITION_DETAIL_SUMMARY",JSON.stringify(summary));
await fs.writeFile("competition-detail-report.json",JSON.stringify({summary,reports},null,2)+"\n");
assert.ok(!blocked&&summary.pages>=4&&summary.verified>0,"Insufficient public coverage evidence");
