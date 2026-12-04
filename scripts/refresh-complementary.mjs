// Limited, server-side enrichment from explicitly matched public fixture cards.
import {parseBtolatDetail,parseBtolatLineup} from "./complementary-parsers.mjs";
import {enrichExisting,sameFixtureIdentity} from "./complementary-enrichment.mjs";
const origin="https://mobile.btolat.com";
const decode=s=>String(s).replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim();
export function selectPublicCards(html,fixtures,now=Date.now()){
 const result=new Map();
 for(const m of html.matchAll(/<li\b[^>]*id=['"]m_\d+['"][^>]*>[\s\S]*?<\/li>/gi)){
  const tag=m[0].slice(0,m[0].indexOf(">")+1);
  const label=decode(tag.match(/\btitle=["']([^"']+)["']/i)?.[1]??"");
  const x=label.match(/^مباراة (.+?) (?:و|ضد) (.+?) (?:فى|في) (.+)$/);
  const links=[...new Set([...m[0].matchAll(/href=["'](\/matches\/details\/\d+)["']/gi)].map(z=>z[1]))];
  if(!x||links.length!==1)continue;
  const [,home,away,comp]=x;
  const hits=fixtures.filter(f=>Math.abs(f.date-now)<=36*3600000&&sameFixtureIdentity(f,{home,away,comp,date:f.date}));
  if(hits.length!==1)continue;
  result.set(links[0],{path:links[0],id:links[0].split("/").pop()});
 }
 return [...result.values()].slice(0,8);
}
export async function complementRegional(competitions,{fetcher=fetch,now=Date.now(),pause=1500,cached=[]}={}){
 const flat=Object.values(competitions).flatMap(x=>x?.matches??[]),observations=[...cached],issues=[],lineups=[];
 let refused=false;
 async function read(path){
  if(refused)throw Error("Source denied requests");
  if(path!=="/match-score"&&!/^\/matches\/(?:details|lineup)\/\d+$/.test(path))throw Error("Invalid public path");
  const r=await fetcher(origin+path,{redirect:"error",signal:AbortSignal.timeout(12000)});
  if([401,403,429].includes(r.status))refused=true;
  if(!r.ok)throw Error("HTTP "+r.status);
  const html=await r.text();
  if(Buffer.byteLength(html)>2_000_000)throw Error("Page too large");
  return html;
 }
 try{
  const selected=selectPublicCards(await read("/match-score"),flat,now);
  for(const link of selected){
   if(refused)break;
   if(pause)await new Promise(r=>setTimeout(r,pause));
   try{
    const page=await read(link.path),obs=parseBtolatDetail(page,link.id);observations.push(obs);
    const hits=flat.filter(f=>sameFixtureIdentity(f,obs));
    const lineupPath="/matches/lineup/"+link.id;
    if(hits.length===1&&hits[0].status==="ft"&&!hits[0].lineupRef&&page.includes('href="'+lineupPath+'"')){
     if(pause)await new Promise(r=>setTimeout(r,pause));
     try{lineups.push(parseBtolatLineup(await read(lineupPath),link.id))}catch(e){issues.push({id:link.id,reason:"lineup: "+e.message})}
    }
   }
   catch(e){issues.push({id:link.id,reason:e.message})}
  }
 }catch(e){issues.push({reason:e.message})}
 const result=enrichExisting(flat,observations);
 const next={};let offset=0;
 for(const [comp,entry] of Object.entries(competitions)){
  const n=entry.matches?.length??0;
  next[comp]={...entry,matches:result.rows.slice(offset,offset+n)};offset+=n;
 }
 return {competitions:next,filled:result.filled,review:[...issues,...result.review],observations:observations.length,lineups};
}
