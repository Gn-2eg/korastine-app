// QA only: deterministic reader tests and disposable regional/competition integration.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {createPublicReader,parsePublicPage,validateLeague} from "./public-page-reader.mjs";
import {mapping,main} from "./fetch-fotmob.mjs";
const html=p=>'<script id="__NEXT_DATA__">'+JSON.stringify({props:{pageProps:p}})+'</script>';
const fixture={id:123,pageUrl:"/matches/home-vs-away/example",home:{id:1,name:"Home"},away:{id:2,name:"Away"},status:{utcTime:"2026-12-02T15:00:00Z"}};
const m=mapping.egy,raw={details:{...m,selectedSeason:"2026/2027",latestSeason:"2026/2027"},fixtures:{allMatches:[fixture]}};
assert.deepEqual(parsePublicPage(html(raw)),raw);
assert.throws(()=>parsePublicPage("<html>empty</html>"));
assert.throws(()=>validateLeague({...raw,fixtures:{allMatches:[fixture,fixture]}},m));
assert.throws(()=>validateLeague({...raw,details:{...raw.details,selectedSeason:"2025/2026"}},m));
assert.throws(()=>validateLeague(raw,mapping["eng.1"]));
const reply=(u,p,status=200)=>({status,ok:status===200,url:String(u),headers:new Headers({"content-type":"text/html"}),text:async()=>html(p)});
let n=0;
const denied=createPublicReader({pause:0,fetcher:async u=>{n++;return reply(u,{},429)}});
await assert.rejects(()=>denied.league(m),/refused/);
await assert.rejects(()=>denied.league(m),/stopped/);
assert.equal(n,1);
const good=createPublicReader({pause:0,fetcher:async u=>reply(u,raw)});
assert.deepEqual(await good.league(m),raw);
await assert.rejects(()=>good.match({...fixture,pageUrl:"https://example.com/"}),/public match link/);
const wrong=createPublicReader({pause:0,fetcher:async u=>reply(u,{general:{matchId:999},header:{status:{utcTime:fixture.status.utcTime}}})});
await assert.rejects(()=>wrong.match(fixture),/identity/);
console.log("READER_UNIT_PASS parser, identity, duplicates, season, denial circuit, match identity");
if(process.argv.includes("--competition")){
 const targets=["egy","egylc","caf.confed","eng.1"];
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),"ks-public-qa-"));
 try{
  const prior=new Map();
  for(const key of targets){
   for(const name of [key+".json","matches."+key+".json"]){
    try{const bytes=await fs.readFile("provider-data/"+name);await fs.writeFile(path.join(dir,name),bytes);prior.set(name,bytes)}catch(e){if(e.code!=="ENOENT")throw e;}
   }
  }
  const result=await main({targets,dir});
  for(const key of targets){
   const name=key+".json";
   try{
    const bytes=await fs.readFile(path.join(dir,name));const current=JSON.parse(bytes);
    const old=prior.has(name)?JSON.parse(prior.get(name)):null;
    assert.equal(current.competition,key);
    if(old?.season===current.season){
     for(const field of ["ratings","stats","past","history"])assert.ok((current[field]?.length??0)>=(old[field]?.length??0),key+" reduced "+field);
    }
    const unchanged=prior.has(name)&&bytes.equals(prior.get(name));
    console.log("COMPETITION_RESULT",JSON.stringify({key,unchanged,at:current.at,ratings:current.ratings?.length??0,stats:current.stats?.length??0,history:current.history?.length??0}));
   }catch(e){if(e.code==="ENOENT"){console.log("COMPETITION_MISSING",key);continue}throw e}
  }
  console.log("INTEGRATION_SUMMARY",JSON.stringify(result));
 }finally{await fs.rm(dir,{recursive:true,force:true})}
}
