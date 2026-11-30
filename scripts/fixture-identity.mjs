// Independent, advisory comparisons. A mismatch is not evidence of which feed is correct.
import fs from "node:fs";
const registry=JSON.parse(fs.readFileSync(new URL("./fixture-aliases.json",import.meta.url),"utf8"));
const clean=s=>String(s||"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim().replace(/\s+/g," ");
const indexes=new Map();
for(const [comp,groups] of Object.entries(registry.groups)){
 const index=new Map();
 for(const group of groups){const keys=[...new Set(group.map(clean))];for(const k of keys){if(index.has(k))throw Error("alias collision "+comp+" "+k);index.set(k,keys)}}
 indexes.set(comp,index);
}
function names(row,side,map){
 const values=[row[side],row[side+"Raw"]].filter(Boolean),base=values.flatMap(v=>[clean(v),clean(map(row.comp,v))]).filter(Boolean),idx=indexes.get(row.comp);
 return new Set(base.flatMap(k=>idx?.get(k)||[k]));
}
function overlaps(a,b){return [...a].some(v=>b.has(v))}
export function auditIdentity(expected,observed,map=(c,n)=>n){
 const groups=new Map(),findings=[],verified=[];let matched=0,scoreChecked=0;
 for(const row of observed){const key=row.day+"|"+row.comp;if(!groups.has(key))groups.set(key,[]);groups.get(key).push({row,h:names(row,"home",map),a:names(row,"away",map)})}
 const used=new Set();
 for(const row of expected){
 const h=names(row,"home",map),a=names(row,"away",map),pool=groups.get(row.day+"|"+row.comp)||[];
 const pair=pool.filter(o=>overlaps(h,o.h)&&overlaps(a,o.a));
 const close=pair.filter(o=>Number.isFinite(row.date)&&Number.isFinite(o.row.date)&&Math.abs(row.date-o.row.date)<=20*60000);
 const candidates=pool.map(o=>({home:o.row.home,away:o.row.away,homeRaw:o.row.homeRaw,awayRaw:o.row.awayRaw,date:o.row.date,homeMatch:overlaps(h,o.h),awayMatch:overlaps(a,o.a)})).filter(o=>o.homeMatch||o.awayMatch).sort((a,b)=>(Number(b.homeMatch)+Number(b.awayMatch))-(Number(a.homeMatch)+Number(a.awayMatch))||Math.abs(a.date-row.date)-Math.abs(b.date-row.date)).slice(0,6);
 const add=(kind,extra={})=>findings.push({kind,comp:row.comp,day:row.day,home:row.home,away:row.away,date:row.date,candidates,...extra});
 if(close.length!==1){const placeholder=/^(?:TBC|TBD|TBA|TBD (?:Home|Away))$/i;add(close.length>1?"ambiguous-match":pair.length?"kickoff-differs":placeholder.test(row.home)||placeholder.test(row.away)?"unresolved-opponent":"unmatched-or-alias");continue}
 const hit=close[0];if(used.has(hit)){add("reused-match");continue}used.add(hit);matched++;verified.push({comp:row.comp,day:row.day,home:row.home,away:row.away,displayedHome:hit.row.home,displayedAway:hit.row.away,displayedHomeRaw:hit.row.homeRaw,displayedAwayRaw:hit.row.awayRaw,kickoffDeltaMinutes:Math.round((hit.row.date-row.date)/60000)});
 if(row.status==="ft"&&hit.row.status==="ft"&&[row.hs,row.as,hit.row.hs,hit.row.as].every(Number.isInteger)){scoreChecked++;if(row.hs!==hit.row.hs||row.as!==hit.row.as)add("final-score-differs",{expectedScore:[row.hs,row.as],displayedScore:[hit.row.hs,hit.row.as]})}
 if(row.status==="ft"&&hit.row.status==="upcoming")add("finished-vs-upcoming");
 }
 return {expected:expected.length,matched,scoreChecked,findings,verified};
}
