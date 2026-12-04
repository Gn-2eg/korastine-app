// Inspect explicitly linked public match pages for complementary statistics/player data.
// No guesses at hidden endpoints, no writes, stop at access refusal.
import {parseBtolatDetail} from "./complementary-parsers.mjs";
import {createPublicReader} from "./public-page-reader.mjs";
import {mapping} from "./fetch-fotmob.mjs";
import {sameFixtureIdentity} from "./complementary-enrichment.mjs";
const reader=createPublicReader(),raw=await reader.league(mapping.egylc);
const targets=[["235413","6019557"],["235418","6019579"]];
const origin="https://mobile.btolat.com";let refused=false,last=0;
async function read(p){
 if(refused)throw Error("Access refused");
 const u=new URL(p,origin);if(u.origin!==origin||!/^\/matches\/[a-z]+\/\d+$/i.test(u.pathname)||u.search||u.hash)throw Error("Unexpected public link");
 const delay=Math.max(0,1500-(Date.now()-last));if(delay)await new Promise(r=>setTimeout(r,delay));last=Date.now();
 const r=await fetch(u,{signal:AbortSignal.timeout(15000),redirect:"error"});if([401,403,429].includes(r.status))refused=true;
 if(!r.ok)throw Error("HTTP "+r.status);
 const h=await r.text();if(Buffer.byteLength(h)>2000000)throw Error("Large page");return h;
}
const clean=s=>String(s??"").replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim();
for(const [id,fixtureId] of targets){
 if(refused)break;
 try{
  const fixture=raw.fixtures.allMatches.find(m=>String(m.id)===fixtureId);
  if(!fixture)throw Error("Missing verified fixture");
  const h=await read("/matches/details/"+id),obs=parseBtolatDetail(h,id);
  const m={comp:"egylc",date:Date.parse(fixture.status.utcTime),home:fixture.home.name,away:fixture.away.name};
  if(!sameFixtureIdentity(m,obs))throw Error("Fixture identity mismatch");
  const links=[...new Map([...h.matchAll(/<a\b[^>]*href=["'](\/matches\/[a-z]+\/\d+)["'][^>]*>([\s\S]*?)<\/a>/gi)].filter(x=>x[1].endsWith("/"+id)).map(x=>[x[1],clean(x[2])])).entries()];
  console.log("PUBLIC_DETAIL_LINKS",JSON.stringify({id,fixtureId,links,score:fixture.status.scoreStr}));
  for(const [link,label] of links){
   if(refused)break;
   if(!/إحصائ|احصائ|أحداث|احداث|تقييم|stats|statistic|events|rating/i.test(label+" "+link)||link.includes("/details/"))continue;
   const page=await read(link);
   const terms=["الاستحواذ","التسديدات","الركنيات","الأخطاء","تقييم","البطاقات","التمريرات","هدف"];
   const snippets=terms.flatMap(term=>{const i=page.indexOf(term);return i<0?[]:[{term,html:page.slice(Math.max(0,i-300),i+500).replace(/\s+/g," ")}]});
   console.log("PUBLIC_DETAIL_SECTION",JSON.stringify({id,link,label,title:clean(page.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]),snippets}));
  }
 }catch(e){console.log("PUBLIC_DETAIL_REVIEW",JSON.stringify({id,reason:e.message}))}
}
console.log("COMPLEMENT_CENTER_PROBE_END",JSON.stringify({refused,writes:0}));
