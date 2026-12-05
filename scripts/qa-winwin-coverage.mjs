import fs from "node:fs";
import assert from "node:assert/strict";
import {parseWinwinState} from "./winwin-enrichment.mjs";
import {publicMatchSummary,describeSection} from "./winwin-public-details.mjs";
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
 // Discover actual match links in the already embedded public listing state.
 const inventory={objects:0,matchObjects:0,links:0,shapes:[]},linked=new Set();
 function walk(v,depth=0){
  if(!v||typeof v!=="object"||depth>12||inventory.objects>=50000)return;
  inventory.objects++;
  if(!Array.isArray(v)){
   const keys=Object.keys(v);
   if((keys.some(k=>/team1|homeTeam/i.test(k))&&keys.some(k=>/team2|awayTeam/i.test(k)))||keys.includes("kickoffTime")){
    inventory.matchObjects++;
    if(inventory.shapes.length<5)inventory.shapes.push({keys:keys.slice(0,35),league:v.league?.name,leagueId:v.league?.id});
   }
   for(const k of ["link","url","href"]){
    if(typeof v[k]!=="string")continue;
    try{const u=new URL(v[k],origin),p=decodeURIComponent(u.pathname);
     if(u.origin!==origin&&!u.search)continue;
     if(u.origin===origin&&!u.search&&!u.hash&&p.startsWith("/كرة-قدم/مباراة/")&&p.split("/").length===4){
      const label=v.league?.name??v.organizer?.name??"embedded-public";
      if(!linked.has(u.pathname)){linked.add(u.pathname);const rows=groups.get(label)??[];if(!rows.includes(u.pathname))rows.push(u.pathname);groups.set(label,rows)}
     }
    }catch{}
   }
  }
  for(const x of Object.values(v))walk(x,depth+1);
 }
 for(const [k,v] of Object.entries(s))if(/component-data-match-landing-section/.test(k))walk(v);
 inventory.links=linked.size;report.embeddedInventory=inventory;console.log("WINWIN_EMBEDDED_INVENTORY",JSON.stringify(inventory));
 report.listing=[...groups].map(([league,paths])=>({league,matches:paths.length}));
 console.log("WINWIN_PUBLIC_LISTING",JSON.stringify(report.listing));
 const paths=[];for(let i=0;i<2;i++)for(const [league,arr] of groups)if(arr[i])paths.push({league,path:arr[i]});
 const used=new Set(paths.map(x=>x.path));for(const path of advertised)if(!used.has(path)){used.add(path);paths.push({league:"public-link",path})}
 // Explicit public match page verified from the search result and user screenshots.
 const sample=new URL("/كرة-قدم/مباراة/نيوم-ضد-الخلود-2026-12-04",origin).pathname;
 paths.unshift({league:"دوري روشن السعودي",path:sample});
 for(const {league,path} of paths.slice(0,12)){
  if(refused)break;
  const result={league,path};await new Promise(r=>setTimeout(r,1500));
  try{
   const html=await read(path),s=parseWinwinState(html);
   const matches=Object.entries(s).filter(([k,v])=>/^api-https---www-winwin-com-api-matches-\d+-v-01$/.test(k)&&v&&String(v.id)===k.match(/matches-(\d+)/)[1]&&new URL(v.link,origin).pathname===path);
   if(matches.length!==1)throw Error("Public match identity ambiguous");
   const m=matches[0][1];
   result.id=m.id;result.leagueId=m.league?.id??null;result.status=m.status;
   const detail=publicMatchSummary(s,m.id);
   result.verifiedSummary=!!detail;
   if(path===sample){
    const board=JSON.parse(fs.readFileSync("scoreboards/20261204.json","utf8")).boards["ksa.1"];
    const event=board.events.find(e=>String(e.id)==="401900863");
    const teams=event?.competitions?.[0]?.competitors??[];
    result.targetComparison={canonicalId:event?.id,canonicalKick:event?.date,canonicalTeams:teams.map(t=>({side:t.homeAway,name:t.team?.displayName,score:t.score})),sourceScore:[m.team1Score,m.team2Score],sourceClock:m.kickoffTime,sourceDay:m.date};
    console.log("WINWIN_TARGET_COMPARISON",JSON.stringify(result.targetComparison));
    if(detail){
      const sections=detail.sections;
      const countLineup=x=>{const formation=x?.formation;return {shape:describeSection(formation),coach:describeSection(x?.coach),substitutes:describeSection(x?.substitutes)}};
      console.log("WINWIN_TARGET_LINEUPS",JSON.stringify({home:countLineup(sections.matchLineups?.team1Lineup),away:countLineup(sections.matchLineups?.team2Lineup)}));
      console.log("WINWIN_TARGET_PLAYER_STATS",JSON.stringify(describeSection(sections.matchExtraDetails?.playerStats)));
    }
   }
   result.detailSections=Object.fromEntries(Object.entries(detail?.sections??{}).map(([k,v])=>[k,describeSection(v)]));
   console.log("WINWIN_VERIFIED_DETAIL",JSON.stringify({id:m.id,status:m.status,verified:!!detail,sections:result.detailSections}));
   result.identity={league:m.league?.name,home:m.team1?.name,away:m.team2?.name,day:m.date,clock:m.kickoffTime,stadium:m.stadium,channels:(m.matchChannels??[]).map(x=>x.name).filter(Boolean)};
   result.advertisedDetailLinks=[...new Set([...html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)].flatMap(a=>{try{const u=new URL(a[1].replace(/&amp;/g,"&"),origin);return u.origin===origin&&u.pathname.startsWith(path+"/")?[u.pathname]:[]}catch{return []}}))].slice(0,12);
   result.componentShapes=Object.entries(s).filter(([k])=>/match-summary-section|subpage-navigation/.test(k)).map(([k,v])=>({key:k.includes("navigation")?"navigation":"summary",shape:Array.isArray(v)?v.slice(0,5).map(x=>({keys:Object.keys(x??{}).slice(0,25)})):Object.keys(v??{}).slice(0,35)}));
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
 assert.ok(report.matches.some(x=>x.targetComparison&&x.verifiedSummary),"Completed target match summary not verified");
report.summary={leagues:report.listing.length,listed:report.listing.reduce((a,b)=>a+b.matches,0),sampled:report.matches.length,verified:report.matches.filter(x=>x.id!=null&&!x.error).length};
console.log("WINWIN_COVERAGE_SUMMARY",JSON.stringify({...report.summary,refused,error:report.error}));
fs.writeFileSync("winwin-coverage-report.json",JSON.stringify(report,null,2)+"\n");
