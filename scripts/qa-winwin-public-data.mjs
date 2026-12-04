// Read public HTML only. Do not call the hydration-state internal API URLs.
import assert from "node:assert/strict";
import {inspectWinwin} from "./complementary-parsers.mjs";
import {parseWinwinMatch,matchWinwinEvent,applyWinwinChannel,winwinPublicLinks} from "./winwin-enrichment.mjs";
import fs from "node:fs/promises";
const origin="https://www.winwin.com";
const day="/كرة-قدم/مواعيد-ونتائج-مباريات-اليوم-بث-مباشر";
const match="/كرة-قدم/مباراة/شباب-بلوزداد-ضد-الجمارك-2026-12-01";
let refused=false;
async function read(path){
 if(refused)throw Error("source refused");
 const r=await fetch(origin+path,{redirect:"error",signal:AbortSignal.timeout(15000)});
 if([401,403,429].includes(r.status))refused=true;
 if(!r.ok)throw Error("HTTP "+r.status);
 const html=await r.text();if(Buffer.byteLength(html)>2_000_000)throw Error("oversized document");
 return html;
}
function state(html){
 const s=html.match(/<script\b[^>]*id=["']ng-state["'][^>]*>([\s\S]*?)<\/script>/i);
 if(!s)throw Error("Missing public state");return JSON.parse(s[1]);
}
function shape(x,d=0){
 if(d>4)return Array.isArray(x)?{length:x.length}:typeof x;
 if(Array.isArray(x))return {length:x.length,first:x.length?shape(x[0],d+1):null};
 if(x&&typeof x==="object")return Object.fromEntries(Object.entries(x).slice(0,60).map(([k,v])=>[k,shape(v,d+1)]));
 return typeof x==="string"?x.slice(0,180):x;
}
const today=await read(day),stateDay=state(today);
console.log("WINWIN_DAY_KEYS",JSON.stringify(Object.keys(stateDay).slice(0,35)));
for(const [k,v] of Object.entries(stateDay)){
 if(!/match|fixture|schedule|score/i.test(k))continue;
 console.log("WINWIN_DAY_SHAPE",JSON.stringify({key:k,shape:shape(v)}).slice(0,9000));
}
const links=[...new Set([...today.matchAll(/href=["']([^"']+)["']/gi)].map(m=>{try{return decodeURIComponent(m[1])}catch{return ""}}).filter(p=>p.startsWith("/كرة-قدم/مباراة/")))];
console.log("WINWIN_PUBLIC_LINKS",JSON.stringify({count:links.length,sample:links.slice(0,6)}));
await new Promise(r=>setTimeout(r,1500));
const html=await read(match),st=state(html),events=inspectWinwin(html);
assert.equal(events.length,1);
for(const [k,v] of Object.entries(st)){
 if(!/api-matches-3352591-v-01$|match-summary-section.*status-ended$/.test(k))continue;
 console.log("WINWIN_MATCH_SHAPE",JSON.stringify({key:k,shape:shape(v)}).slice(0,18000));
}
const espn=await fetch("https://site.api.espn.com/apis/site/v2/sports/soccer/caf.confed/summary?event=401912490",{signal:AbortSignal.timeout(15000)});
let independent;
if(espn.ok){
 const j=await espn.json(),c=j.header?.competitions?.[0];independent=c;
 console.log("INDEPENDENT_MATCH",JSON.stringify({id:c?.id,date:c?.date,status:c?.status?.type?.state,teams:c?.competitors?.map(x=>({side:x.homeAway,name:x.team?.displayName,score:x.score})),venue:j.gameInfo?.venue?.fullName}));
}
console.log("WINWIN_PROBE_PASS",JSON.stringify({publicEvents:events.length,timezoneExplicit:/Z$|[+-]\d\d:\d\d$/.test(events[0].startDate||""),productionWrites:0}));

const obs=parseWinwinMatch(html,match);
assert.ok(obs,"Public final match identity missing");
assert.equal(obs.id,"3352591");assert.equal(obs.comp,"caf.confed");
assert.equal(obs.channel,"الجزائرية الأولى");assert.equal(obs.hs,6);assert.equal(obs.as,0);
assert.equal(parseWinwinMatch(html,"/كرة-قدم/مباراة/other"),null);

assert.ok(independent,"Missing independent completed fixture");
const event={id:independent.id,date:independent.date,status:independent.status,competitions:[{competitors:independent.competitors,venue:{fullName:"Stade de Nelson Mandela"}}]};
const ref=matchWinwinEvent([event],"caf.confed",obs);assert.ok(ref,"Independent fixture must corroborate the public match");
const next=applyWinwinChannel(event,ref);
assert.equal(next.ksComplement.channel,"الجزائرية الأولى");
assert.deepEqual(next.competitions,event.competitions);assert.deepEqual(next.status,event.status);
assert.equal(matchWinwinEvent([event,event],"caf.confed",obs),null);
assert.equal(matchWinwinEvent([event],"caf.confed",{...obs,hs:5}),null);
assert.equal(matchWinwinEvent([event],"caf.confed",{...obs,clock:"20:00"}),null);
assert.equal(matchWinwinEvent([event],"caf.confed",{...obs,home:obs.away,away:obs.home}),null);
assert.equal(matchWinwinEvent([event],"caf.champions",obs),null);
assert.equal(applyWinwinChannel({...event,date:"2026-12-02T19:00Z"},ref).ksComplement,undefined);
const changed=structuredClone(event);changed.competitions[0].competitors[0].score="5";
assert.equal(applyWinwinChannel(changed,ref).ksComplement,undefined);
const code=await fs.readFile("live.js","utf8");
const L=new Function("window","localStorage",code+";return window.KS_LIVE")({}, {getItem:()=>null,setItem:()=>{}});
assert.ok(L);
console.log("WINWIN_ENRICHMENT_PASS",JSON.stringify({id:ref.id,channel:ref.channel,score:[ref.hs,ref.as],sourceLinks:winwinPublicLinks(today).length,fixtureCount:1,productionWrites:0,venuePreserved:true}));

