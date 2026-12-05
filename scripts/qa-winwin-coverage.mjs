import fs from "node:fs";
import assert from "node:assert/strict";
import {parseWinwinState} from "./winwin-enrichment.mjs";
const origin="https://www.winwin.com",list="/كرة-قدم/مواعيد-ونتائج-مباريات-اليوم-بث-مباشر";
let refused=false;
async function read(path){
 if(refused)throw Error("Source refused");
 const url=new URL(path,origin);
 assert.equal(url.origin,origin);
 const r=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(15000)});
 if([401,403,429].includes(r.status))refused=true;
 if(!r.ok)throw Error("HTTP "+r.status);
 const html=await r.text();if(Buffer.byteLength(html)>4000000)throw Error("Oversized page");
 return html;
}
const report={source:"public Winwin pages",matches:[],listing:[],refused:false};
const value=v=>typeof v==="string"?v.trim().length>0:Array.isArray(v)?v.length>0:v&&typeof v==="object"?Object.keys(v).length>0:v!==null&&v!==undefined;
try{
 const html=await read(list),s=parseWinwinState(html);
 const all=(s["page-info-/matches"]?.structuredData??[]).filter(e=>e?.["@type"]==="SportsEvent");
 const groups=new Map();
 // The SEO JSON-LD may expose only the first ten fixtures. Inventory other
 // match links actually advertised by the public page, without calling hidden endpoints.
 const advertised=new Set();
 for(const a of html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)){
  try{const u=new URL(a[1].replace(/&amp;/g,"&"),origin),p=decodeURIComponent(u.pathname);
   if(u.origin===origin&&!u.search&&!u.hash&&p.startsWith("/كرة-قدم/مباراة/")&&p.split("/").length===4)advertised.add(u.pathname);
  }catch{}
 }
 report.discovery={seoEvents:all.length,advertisedMatchLinks:advertised.size,stateShapes:Object.entries(s).filter(([k])=>/match|league/i.test(k)).map(([k,v])=>({key:k.replace(/\d+/g,"#"),type:Array.isArray(v)?"array":typeof v,length:Array.isArray(v)?v.length:undefined,fields:v&&typeof v==="object"&&!Array.isArray(v)?Object.keys(v).slice(0,20):undefined})).slice(0,35)};
 console.log("WINWIN_DISCOVERY",JSON.stringify(report.discovery));
 for(const e of all){
  try{
   const u=new URL(e.url,origin),p=decodeURIComponent(u.pathname);
   if(u.origin!==origin||u.search||u.hash||!p.startsWith("/كرة-قدم/مباراة/")||p.split("/").length!==4)continue;
   const name=e.organizer?.name??"unknown";
   const arr=groups.get(name)??[];
   if(!arr.some(x=>x===u.pathname))arr.push(u.pathname);groups.set(name,arr);
  }catch{}
 }
 report.listing=[...groups].map(([league,paths])=>({league,matches:paths.length}));
 console.log("WINWIN_PUBLIC_LISTING",JSON.stringify(report.listing));
 const paths=[];for(let i=0;i<2;i++)for(const [league,arr] of groups)if(arr[i])paths.push({league,path:arr[i]});
 const used=new Set(paths.map(x=>x.path));for(const path of advertised)if(!used.has(path)){used.add(path);paths.push({league:"public-link",path})}
 for(const {league,path} of paths.slice(0,12)){
  if(refused)break;
  const result={league,path};await new Promise(r=>setTimeout(r,1500));
  try{
   const html=await read(path),s=parseWinwinState(html);
   const matches=Object.entries(s).filter(([k,v])=>/^api-https---www-winwin-com-api-matches-\d+-v-01$/.test(k)&&v&&String(v.id)===k.match(/matches-(\d+)/)[1]&&new URL(v.link,origin).pathname===path);
   if(matches.length!==1)throw Error("Public match identity ambiguous");
   const m=matches[0][1];
   result.id=m.id;result.leagueId=m.league?.id??null;result.status=m.status;
   result.identity={league:m.league?.name,home:m.team1?.name,away:m.team2?.name,day:m.date,clock:m.kickoffTime,stadium:m.stadium,channels:(m.matchChannels??[]).map(x=>x.name).filter(Boolean)};
   result.advertisedDetailLinks=[...new Set([...html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)].flatMap(a=>{try{const u=new URL(a[1].replace(/&amp;/g,"&"),origin);return u.origin===origin&&u.pathname.startsWith(path+"/")?[u.pathname]:[]}catch{return []}}))].slice(0,12);
   result.stateKeys=Object.keys(s).map(k=>k.replace(/\d+/g,"#")).slice(0,35);
   result.fieldPresence=Object.fromEntries(Object.keys(m).filter(k=>/stadium|venue|referee|official|channel|comment|lineup|formation|event|stat|rating|score|kickoff/i.test(k)).map(k=>[k,!!value(m[k])]));
   result.channelFields=[...new Set((Array.isArray(m.matchChannels)?m.matchChannels:[]).flatMap(x=>Object.keys(x??{})))];
   result.publicSections=Object.keys(s).filter(k=>/lineup|statistic|rating|event|comment|formation/i.test(k)).map(k=>k.replace(/\d+/g,"#")).slice(0,30);
  }catch(e){result.error=String(e.message).slice(0,120)}
  report.matches.push(result);console.log("WINWIN_PUBLIC_MATCH",JSON.stringify(result));
 }
}catch(e){report.error=String(e.message).slice(0,160)}
report.refused=refused;
 // A green CI run alone is not evidence of source coverage.
 assert.ok(report.matches.some(x=>x.id!=null&&!x.error),"No verified public matches");
report.summary={leagues:report.listing.length,listed:report.listing.reduce((a,b)=>a+b.matches,0),sampled:report.matches.length,verified:report.matches.filter(x=>x.id!=null&&!x.error).length};
console.log("WINWIN_COVERAGE_SUMMARY",JSON.stringify({...report.summary,refused,error:report.error}));
fs.writeFileSync("winwin-coverage-report.json",JSON.stringify(report,null,2)+"\n");
