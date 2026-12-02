// QA only: compare already configured sources; no production writes.
const wait=()=>new Promise(r=>setTimeout(r,1500));
const log=(k,v)=>console.log(k,JSON.stringify(v));
const blocked=new Set();
async function read(url,kind){
 const u=new URL(url);if(blocked.has(u.origin))return null;
 try{const r=await fetch(u,{signal:AbortSignal.timeout(12000)});
 log('HTTP',{host:u.host,status:r.status,path:u.pathname});
 if([401,403,429].includes(r.status))blocked.add(u.origin);
 if(!r.ok)return null;
 if(kind==='html'){const h=await r.text();const s=h.match(/<script[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);return s?JSON.parse(s[1]).props?.pageProps:null}
 return await r.json();
 }catch(e){log('ERROR',{host:u.host,message:e.message});return null}
}
const base='https://www.fotmob.com';
const espn='https://site.api.espn.com/apis/site/v2/sports/soccer/';
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(fc|sc|cf)\b/g,'').replace(/[^a-z0-9]/g,'');
const alias=s=>({lafc:'losangeles',losangelesfootballclub:'losangeles',stlouiscity:'stlouiscity',stlouis:'stlouiscity',newenglandrevolution:'newenglandrevolution',vancouverwhitecaps:'vancouverwhitecaps',charlotte:'charlotte',cincinnati:'cincinnati',dallas:'dallas',philadelphiaunion:'philadelphiaunion',columbuscrew:'columbuscrew',sanjoseearthquakes:'sanjoseearthquakes',houstondynamo:'houstondynamo'}[normalize(s)]??normalize(s));
const rows=p=>p?.fixtures?.allMatches??[];
const pair=e=>[e.home?.name,e.away?.name];
const teams=e=>{const t=e.competitions?.[0]?.competitors??[];return ['home','away'].map(k=>t.find(x=>x.homeAway===k)?.team?.displayName)};
const official=[
 ['New England Revolution','Philadelphia Union','2026-12-03T00:00:00Z'],
 ['St. Louis CITY SC','LAFC','2026-12-03T01:30:00Z'],
 ['San Jose Earthquakes','Houston Dynamo FC','2026-12-03T03:00:00Z'],
 ['Charlotte FC','FC Cincinnati','2026-12-06T17:00:00Z']
];
const mls=rows(await read(base+'/leagues/130/fixtures/mls','html'));
for(const [h,a,date] of official){
 const ms=mls.filter(x=>alias(x.home?.name)===alias(h)&&alias(x.away?.name)===alias(a)&&Math.abs(Date.parse(x.status?.utcTime)-Date.parse(date))<24*3600000);
 log('MLS_OFFICIAL',{home:h,away:a,officialUTC:date,matched:ms.map(x=>({id:x.id,teams:pair(x),utc:x.status?.utcTime,exact:Date.parse(x.status?.utcTime)===Date.parse(date)}))});
}
for(const day of ['20261202','20261203','20261205','20261206','20261207']){
 await wait();const data=await read(espn+'usa.1/scoreboard?dates='+day,'json');
 const ev=(data?.events??[]).map(e=>({id:e.id,teams:teams(e),utc:e.date,state:e.status?.type?.state}));
 log('MLS_ESPN',{day,count:ev.length,events:ev});
}
for(const [key,id,slug,target] of [['egylc',10270,'league-cup','6019557'],['caf.confed',9468,'caf-confed-cup','1000021274']]){
 await wait();const p=await read(base+'/leagues/'+id+'/fixtures/'+slug,'html');const m=rows(p).find(x=>String(x.id)===target);
 if(!m){log('MISSING_SAMPLE',{key,target});continue}
 const date=m.status.utcTime.slice(0,10),day=date.replace(/-/g,'');
 log('TARGET',{key,id:target,teams:pair(m),date,score:m.status?.scoreStr});
 if(key==='caf.confed'){
  await wait();const b=await read(espn+key+'/scoreboard?dates='+day,'json');
  const es=(b?.events??[]);log('CAF_BOARD',{day,count:es.length,events:es.map(e=>({id:e.id,teams:teams(e),date:e.date}))});
  const match=es.find(e=>String(e.id)==='401912490'&&alias(teams(e)[0])===alias(pair(m)[0])&&normalize(teams(e)[1])==='douanes'&&normalize(pair(m)[1])==='asdouanes'&&Math.abs(Date.parse(e.date)-Date.parse(m.status.utcTime))<3600000);
  if(match){await wait();const s=await read(espn+key+'/summary?event='+encodeURIComponent(match.id),'json');log('CAF_COMPLEMENT',{id:match.id,rosters:s?.rosters?.map(x=>({count:x.roster?.length??0})),boxscoreTeams:s?.boxscore?.teams?.length??0,playerGroups:s?.boxscore?.players?.length??0,plays:s?.plays?.length??0,keys:Object.keys(s??{})})}
 }else{
  await wait();const b=await read('https://curvaegypt.com/api/football/fixtures?date='+date,'json');
  const groups=Array.isArray(b)?b:b?.matches??b?.fixtures??b?.data??[];
  log('EGYPT_COMPLEMENT',{date,rootKeys:Object.keys(b??{}),arrayLength:Array.isArray(groups)?groups.length:null,sampleKeys:Array.isArray(groups)?Object.keys(groups[0]??{}):Object.keys(groups??{}),targetNames:pair(m),candidateRows:Array.isArray(groups)?groups.map(x=>({id:x.id,home:x.home?.name,away:x.away?.name,score:x.score,venue:x.venue,detailKeys:Object.keys(x)})):[]});
 }
}
log('SUMMARY',{blocked:[...blocked],productionWrites:0,scope:'diagnostic only'});
