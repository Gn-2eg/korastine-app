const ORIGINS=new Set(["https://korastine.de5.net","https://gn-2eg.github.io"]);
const COMPS=new Set("uefa.champions eng.1 ksa.1 ksa.kings.cup esp.1 ita.1 ger.1 fra.1 uefa.europa uefa.europa.conf caf.champions caf.confed afc.champions fifa.world fifa.worldq.caf fifa.worldq.uefa fifa.worldq.afc fifa.worldq.conmebol caf.nations uefa.euro conmebol.america afc.asian.cup uefa.nations fifa.friendly eng.fa eng.league_cup esp.copa_del_rey ita.coppa_italia usa.1 tur.1".split(" "));
function out(body,status,origin){return Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Vary":"Origin",...(ORIGINS.has(origin)?{"Access-Control-Allow-Origin":origin}:{})}})}
const score=v=>typeof v==="number"||typeof v==="string"&&/^\d+$/.test(v.trim())?Number.isInteger(Number(v))&&Number(v)>=0?Number(v):null:null;
const id=v=>/^\d{1,20}$/.test(String(v||""))?String(v):null;
function normalize(data,comp,day,version){
 if(!Array.isArray(data.events)||!Number.isFinite(data.ksFetchedAt)||typeof data.ksStale!=="boolean"||!(version===3?[4000,10000,20000,60000,180000]:[10000,20000,60000,180000]).includes(data.ksCacheMs))throw Error("invalid");
 const matches=[],seen=new Set();
 for(const e of data.events){const k=id(e.id),date=Date.parse(e.date),teams=e.competitions?.[0]?.competitors||[],h=teams.filter(t=>t.homeAway==="home"),a=teams.filter(t=>t.homeAway==="away"),state=e.status?.type?.state;
 if(!k||seen.has(k)||!Number.isFinite(date)||h.length!==1||a.length!==1||!id(h[0].team?.id)||!id(a[0].team?.id)||!["pre","in","post"].includes(state))throw Error("invalid match");
 seen.add(k);const hs=score(h[0].score),as=score(a[0].score),statusCode=String(e.status?.type?.name||"");
 const status=/POSTPONED/.test(statusCode)?"pp":/CANCEL/.test(statusCode)?"cancelled":/ABANDON/.test(statusCode)?"abandoned":/SUSPEND/.test(statusCode)?"suspended":state==="in"?"live":state==="post"?"ft":"upcoming";
 if(["live","ft"].includes(status)&&(hs===null||as===null))throw Error("invalid score");
 const details=e.competitions?.[0]?.details;let goalIds=null;if(["live","ft"].includes(status)&&Array.isArray(details)&&hs!==null&&as!==null){let ids=[],seenGoals=new Set(),hc=0,ac=0,valid=true;for(const g of details){if(g?.scoringPlay!==true)continue;const side=String(g.team?.id)===String(h[0].team.id)?'h':String(g.team?.id)===String(a[0].team.id)?'a':null;const gid=id(g.id);if(!side||!gid||seenGoals.has(side+':'+gid)){valid=false;break}seenGoals.add(side+':'+gid);ids.push(side+':'+gid);if(side==='h')hc++;else ac++}if(valid&&hc===hs&&ac===as)goalIds=ids}const detail=String(e.status?.type?.shortDetail||'').slice(0,64);
 matches.push({...(version>=2?{detail,goalIds}:{}),id:k,kickoff:date,homeId:id(h[0].team.id),awayId:id(a[0].team.id),status,homeScore:["live","ft"].includes(status)?hs:null,awayScore:["live","ft"].includes(status)?as:null,homePenalties:score(h[0].shootoutScore),awayPenalties:score(a[0].shootoutScore),clock:status==="live"?String(e.status?.displayClock||"").slice(0,32):""});
 }
 return {version,competition:comp,day,fetchedAt:data.ksFetchedAt,stale:data.ksStale,cacheMs:data.ksCacheMs,matches};
}

function preflight(request,origin){
 const method=request.headers.get("Access-Control-Request-Method")||"";
 const headers=(request.headers.get("Access-Control-Request-Headers")||"").split(",").map(h=>h.trim().toLowerCase()).filter(Boolean);
 if(!ORIGINS.has(origin)||method!=="GET"||headers.some(h=>!["accept","cache-control","pragma"].includes(h)))return new Response(null,{status:403,headers:{"Vary":"Origin, Access-Control-Request-Method, Access-Control-Request-Headers","Cache-Control":"no-store"}});
 return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"Accept, Cache-Control, Pragma","Access-Control-Max-Age":"600","Vary":"Origin, Access-Control-Request-Method, Access-Control-Request-Headers","Cache-Control":"no-store"}});
}
export default {async fetch(request,env){const url=new URL(request.url),origin=request.headers.get("Origin")||"";
 if(origin&&!ORIGINS.has(origin))return out({error:"forbidden origin"},403,origin);
 if(request.method==="OPTIONS")return preflight(request,origin);
 if(request.method!=="GET")return out({error:"method not allowed"},405,origin);
 if(url.pathname==="/health")return out({ok:true,version:"normalized-preview-2-cadence"},200,origin);
 const route=/^\/v([123])\/scoreboard\/([a-z0-9.]+)$/.exec(url.pathname),m=route?[route[0],route[2]]:null,day=url.searchParams.get("day");
 if(!m||!COMPS.has(m[1])||!/^20\d{6}$/.test(day||"")||url.searchParams.size!==1)return out({error:"invalid request"},400,origin);
 const d=new Date(day.slice(0,4)+"-"+day.slice(4,6)+"-"+day.slice(6,8)+"T00:00:00Z");
 if(!Number.isFinite(+d)||d.toISOString().slice(0,10).replaceAll("-","")!==day||Math.abs(Date.now()-+d)>35*86400000)return out({error:"invalid day"},400,origin);
 try{const res=await env.CORE.fetch("https://korastine-scoreboard-pilot.gn-acc.workers.dev/"+(route[1]==="3"?"scoreboard-fast/":"scoreboard/")+m[1]+"?dates="+day);if(!res.ok)throw Error("unavailable");return out(normalize(await res.json(),m[1],day,Number(route[1])),200,origin)}catch{return out({error:"data temporarily unavailable"},503,origin)}
}};