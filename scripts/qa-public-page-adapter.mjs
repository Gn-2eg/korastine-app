// QA only. Public HTML pages, no private endpoints, no production writes.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {mapping,normalize} from './fetch-fotmob.mjs';
import {leagues,normalizeEgypt} from './fetch-egypt-fixtures.mjs';
import {assertSafeReplacement} from './fixture-safety.mjs';
const log=(key,value)=>console.log(key,JSON.stringify(value));
const origin='https://www.fotmob.com';
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export function parsePublicPage(html){
 const match=html.match(/<script[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
 if(!match)throw Error('Missing public page state');
 const p=JSON.parse(match[1]).props?.pageProps;
 if(!p||typeof p!=='object')throw Error('Invalid public page state');
 return p;
}
export function validateLeague(p,m){
 const d=p?.details,rows=p?.fixtures?.allMatches;
 if(Number(d?.id)!==m.id||d?.country!==m.country||d?.name!==m.name||!d.selectedSeason||d.selectedSeason!==d.latestSeason||!Array.isArray(rows)||!rows.length)throw Error('League identity or season mismatch');
 const ids=new Set();
 for(const r of rows){
  const id=String(r?.id??'');
  if(!/^\d+$/.test(id)||ids.has(id)||!r.home?.name||!r.away?.name||!Number.isFinite(Date.parse(r.status?.utcTime)))throw Error('Invalid or duplicate fixture');
  ids.add(id);
 }
 return rows;
}
let stopped=false;
async function readPublic(path){
 if(stopped)throw Error('Access refusal: audit stopped');
 const u=new URL(path,origin);
 if(u.origin!==origin||!/^\/(leagues|matches)\//.test(u.pathname))throw Error('Unexpected public page URL');
 const r=await fetch(u,{signal:AbortSignal.timeout(15000),redirect:'follow'});
 if([401,403,429].includes(r.status)){stopped=true;throw Error('Access refused '+r.status)}
 if(!r.ok||new URL(r.url).origin!==origin||!r.headers.get('content-type')?.includes('text/html'))throw Error('Unexpected page response '+r.status);
 return parsePublicPage(await r.text());
}
const wait=()=>new Promise(r=>setTimeout(r,1500));
assert.throws(()=>parsePublicPage('<html>empty</html>'));
assert.deepEqual(parsePublicPage('<script id="__NEXT_DATA__">{"props":{"pageProps":{"ok":true}}}</script>'),{ok:true});
assert.throws(()=>validateLeague({},mapping.egy));
const prior=JSON.parse(await fs.readFile('egypt-fixtures.json','utf8'));
const keys=['egy','egylc','egycup','egysuper','tur.1','uae','usa.1','caf.champions','caf.confed'];
let ready=0,review=0;
for(const key of keys){
 const m=mapping[key];
 try{
  const p=await readPublic('/leagues/'+m.id+'/fixtures/'+slug(m.name));
  const rows=validateLeague(p,m);
  const info={key,season:p.details.selectedSeason,rows:rows.length,tableGroups:p.table?.length??0,statsGroups:p.stats?.players?.length??0,fixtureKeys:Object.keys(rows[0])};
  try{const n=normalize(p,key);info.competition={ratings:n.ratings.length,stats:n.stats.length,history:n.history.length};}catch(e){info.competitionError=e.message}
  if(Object.hasOwn(leagues,key)){
   try{
    const data=normalizeEgypt(p,key);
    const old=prior?.competitions?.[key];
    info.candidate=data.matches.length;info.prior=old?.matches?.length??0;
    if(!data.matches.length&&old?.matches?.some(m=>m.date>=Date.now()&&m.date<=Date.now()+33*86400000)&&old.season===data.season)throw Error('unexpected empty season snapshot');
    if(old?.season===data.season)assertSafeReplacement(old.matches,data.matches,{id:m=>m.sourceId,status:m=>m.status,retain:m=>m.date>=Date.now()-32*86400000&&m.date<=Date.now()+32*86400000&&(m.status!=='timeTbd'&&!(m.status==='upcoming'&&m.date<Date.now()-3*3600000)),terminal:v=>['ft','awarded','cancelled'].includes(v),active:v=>['upcoming','live'].includes(v)});
    info.regional='safe replacement dry run';
   }catch(e){info.regionalError=e.message}
  }
  const completed=rows.filter(x=>x.status?.finished===true).sort((a,b)=>Date.parse(b.status.utcTime)-Date.parse(a.status.utcTime));
  const sample=completed.find(x=>[x.pageUrl,x.matchUrl,x.url].some(v=>typeof v==='string'&&v.startsWith('/matches/')));
  if(sample&&['egy','egylc','caf.champions','caf.confed'].includes(key)){
   await wait();
   const path=[sample.pageUrl,sample.matchUrl,sample.url].find(v=>typeof v==='string'&&v.startsWith('/matches/'));
   const detail=await readPublic(path),c=detail.content??{};
   const events=c.matchFacts?.events?.events??[];
   info.detail={id:detail.general?.matchId,expectedId:String(sample.id),identity:String(detail.general?.matchId)===String(sample.id),events:events.length,players:Object.keys(c.playerStats??{}).length,homeStarters:c.lineup?.homeTeam?.starters?.flat(Infinity).length??0,awayStarters:c.lineup?.awayTeam?.starters?.flat(Infinity).length??0,statPeriods:Object.keys(c.stats?.Periods??{}),h2h:c.h2h?.matches?.filter(x=>x.finished===true).length??0};
   if(!info.detail.identity)throw Error('Match identity mismatch');
  }else if(['egy','egylc','caf.champions','caf.confed'].includes(key))info.detail='No public match link in fixture records; not tested';
  info.review=Boolean(info.regionalError||info.competitionError||typeof info.detail==='string');
  if(info.review)review++;else ready++;
  log('ADAPTER',info);
 }catch(e){review++;log('ADAPTER_ERROR',{key,error:e.message});if(stopped)break}
 await wait();
}
log('SUMMARY',{planned:keys.length,ready,review,accessRefused:stopped,productionWrites:0});
if(review||stopped||ready!==keys.length)process.exitCode=1;
