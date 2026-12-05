const LEAGUES=new Set(["uefa.champions","eng.1","ksa.1","ksa.kings.cup","esp.1","ita.1","ger.1","fra.1","uefa.europa","uefa.europa.conf","caf.champions","caf.confed","afc.champions","fifa.world","fifa.worldq.caf","fifa.worldq.uefa","fifa.worldq.afc","fifa.worldq.conmebol","caf.nations","uefa.euro","conmebol.america","afc.asian.cup","uefa.nations","fifa.friendly","eng.fa","eng.league_cup","esp.copa_del_rey","ita.coppa_italia","usa.1","tur.1"]);
const ORIGINS=new Set(["https://korastine.de5.net","https://gn-2eg.github.io"]);
function reply(body,status,origin,extra={}){return new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Vary":"Origin",...(ORIGINS.has(origin)?{"Access-Control-Allow-Origin":origin}:{}),...extra}})}
const inflight=new Map(), recent=new Map(), retries=new Map();
const MAX_STALE=120000;
const nowDay=()=>new Date().toISOString().slice(0,10).replaceAll("-","");
function ttl(data,day,now){const events=data.events;if(events.some(e=>e.status?.type?.state==="in"))return 4000;if(events.some(e=>e.status?.type?.state==="pre"&&Math.abs(Date.parse(e.date)-now)<15*60000))return 20000;return day!==nowDay()?180000:60000}
function safe(old,data){if(!data||!Array.isArray(data.events))throw Error("invalid payload");const ids=new Map();for(const e of data.events){if(!e.id||ids.has(String(e.id))||!Number.isFinite(Date.parse(e.date))||!e.status?.type?.state)throw Error("invalid fixture");ids.set(String(e.id),e)}for(const e of old?.data?.events||[]){const n=ids.get(String(e.id));if(!n)throw Error("unexpected omission");if(e.status?.type?.state==="post"&&["in","pre"].includes(n.status?.type?.state))throw Error("terminal regression")}return data}
function emit(rec,origin,stale,fast=false){return reply({...rec.data,ksFetchedAt:rec.at,ksStale:stale,ksCacheMs:fast?rec.ttl:Math.max(10000,rec.ttl)},200,origin)}
function failureCode(e){const msg=String(e?.message||"");return /^(?:upstream-http-[0-9]{3}|upstream-connection|upstream-json|invalid payload|invalid fixture|unexpected omission|terminal regression)$/.test(msg)?msg:(e?.name==="TimeoutError"||e?.name==="AbortError"?"upstream-timeout":"network-or-runtime-error")}
function prune(map){if(map.size>128)map.delete(map.keys().next().value)}

function preflight(request,origin){
 const method=request.headers.get("Access-Control-Request-Method")||"";
 const headers=(request.headers.get("Access-Control-Request-Headers")||"").split(",").map(h=>h.trim().toLowerCase()).filter(Boolean);
 if(!ORIGINS.has(origin)||method!=="GET"||headers.some(h=>!["accept","cache-control","pragma"].includes(h)))return new Response(null,{status:403,headers:{"Vary":"Origin, Access-Control-Request-Method, Access-Control-Request-Headers","Cache-Control":"no-store"}});
 return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"Accept, Cache-Control, Pragma","Access-Control-Max-Age":"600","Vary":"Origin, Access-Control-Request-Method, Access-Control-Request-Headers","Cache-Control":"no-store"}});
}
export default {async fetch(request,env,ctx){
 const url=new URL(request.url),origin=request.headers.get("Origin")||"";
 if(origin&&!ORIGINS.has(origin))return reply({error:"origin"},403,origin);
 if(request.method==="OPTIONS")return preflight(request,origin);
 if(request.method!=="GET")return reply({error:"method"},405,origin);
 if(url.pathname==="/health")return reply({ok:true,version:"adaptive-pilot-2-cadence",scope:"isolated test",cache:"per edge and isolate"},200,origin);
 const m=/^\/scoreboard(?:-fast)?\/([a-z0-9.]+)$/.exec(url.pathname),day=url.searchParams.get("dates"),fast=url.pathname.startsWith("/scoreboard-fast/");
 if(!m||!LEAGUES.has(m[1])||!/^20\d{6}$/.test(day||"")||url.searchParams.size!==1)return reply({error:"invalid request"},400,origin);
 const date=new Date(day.slice(0,4)+"-"+day.slice(4,6)+"-"+day.slice(6,8)+"T00:00:00Z");
 if(!Number.isFinite(+date)||date.toISOString().slice(0,10).replaceAll("-","")!==day||Math.abs(Date.now()-+date)>35*86400000)return reply({error:"date range"},400,origin);
 const key=m[1]+"|"+day,k=new Request(url.origin+"/scoreboard/"+m[1]+"?dates="+day),now=Date.now();
 let old=recent.get(key);try{const hit=await caches.default.match(k);if(hit){const v=await hit.json();if(v&&Number.isFinite(v.at)&&Array.isArray(v.data?.events)&&(!old||v.at>old.at))old=v}}catch{}
 if(old&&now-(old.checkedAt||old.at)<Math.min(old.ttl,ttl(old.data,day,now)))return emit(old,origin,old.stale===true,fast);
 const retry=retries.get(key);if(retry&&now<retry.until)return old&&now-old.at<MAX_STALE?emit(old,origin,true,fast):reply({error:"temporarily unavailable",reason:retry.reason},503,origin,{"Retry-After":"30"});
 if(!inflight.has(key)){const p=(async()=>{try{let res;try{res=await fetch("https://site.api.espn.com/apis/site/v2/sports/soccer/"+m[1]+"/scoreboard?dates="+day,{signal:AbortSignal.timeout(8000),redirect:"follow",headers:{accept:"application/json"},cf:{cacheTtl:0,cacheEverything:false}})}catch(e){throw Error("upstream-connection")};if(!res.ok)throw Error("upstream-http-"+res.status);let payload;try{payload=await res.json()}catch{throw Error("upstream-json")};const data=safe(old,payload),checkedAt=Date.now(),ageHeader=res.headers.get("Age"),age=ageHeader!==null&&/^\d+$/.test(ageHeader)?Number(ageHeader)*1000:0,at=checkedAt-age;
 if(!Number.isFinite(at)||at<=0||age>MAX_STALE)throw Error("invalid payload");
 const rec=old&&at<=old.at?{...old,checkedAt,stale:true}:{at,checkedAt,ttl:ttl(data,day,checkedAt),data,stale:false};recent.set(key,rec);prune(recent);retries.delete(key);await caches.default.put(k,new Response(JSON.stringify(rec),{headers:{"Cache-Control":"public, max-age="+Math.max(120,Math.ceil(rec.ttl/1000)),"Content-Type":"application/json"}})).catch(()=>{});return rec}catch(e){console.warn("SCOREBOARD_PILOT",failureCode(e));const count=Math.min(4,(retry?.count||0)+1);retries.set(key,{count,reason:failureCode(e),until:Date.now()+Math.min(120000,15000*2**count)});prune(retries);throw e}finally{inflight.delete(key)}})();inflight.set(key,p)}
 try{const rec=await inflight.get(key);return emit(rec,origin,rec.stale===true,fast)}catch(e){return old&&Date.now()-old.at<MAX_STALE?emit(old,origin,true,fast):reply({error:"temporarily unavailable",reason:failureCode(e)},503,origin,{"Retry-After":"30"})}
}};