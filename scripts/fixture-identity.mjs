// Independent, advisory comparisons. A mismatch is not evidence of which feed is correct.
const clean=s=>String(s||"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim().replace(/\s+/g," ");
function names(row,side,map){const values=[row[side],row[side+"Raw"]].filter(Boolean);return new Set(values.flatMap(v=>[clean(v),clean(map(row.comp,v))]).filter(Boolean))}
function overlaps(a,b){return [...a].some(v=>b.has(v))}
export function auditIdentity(expected,observed,map=(c,n)=>n){
 const groups=new Map(),findings=[];let matched=0,scoreChecked=0;
 for(const row of observed){const key=row.day+"|"+row.comp;if(!groups.has(key))groups.set(key,[]);groups.get(key).push({row,h:names(row,"home",map),a:names(row,"away",map)})}
 const used=new Set();
 for(const row of expected){
 const h=names(row,"home",map),a=names(row,"away",map),pool=groups.get(row.day+"|"+row.comp)||[];
 const pair=pool.filter(o=>overlaps(h,o.h)&&overlaps(a,o.a));
 const close=pair.filter(o=>Number.isFinite(row.date)&&Number.isFinite(o.row.date)&&Math.abs(row.date-o.row.date)<=20*60000);
 const add=(kind,extra={})=>findings.push({kind,comp:row.comp,day:row.day,home:row.home,away:row.away,...extra});
 if(close.length!==1){add(close.length>1?"ambiguous-match":pair.length?"kickoff-differs":"unmatched-or-alias");continue}
 const hit=close[0];if(used.has(hit)){add("reused-match");continue}used.add(hit);matched++;
 if(row.status==="ft"&&hit.row.status==="ft"&&[row.hs,row.as,hit.row.hs,hit.row.as].every(Number.isInteger)){scoreChecked++;if(row.hs!==hit.row.hs||row.as!==hit.row.as)add("final-score-differs",{expectedScore:[row.hs,row.as],displayedScore:[hit.row.hs,hit.row.as]})}
 if(row.status==="ft"&&hit.row.status==="upcoming")add("finished-vs-upcoming");
 }
 return {expected:expected.length,matched,scoreChecked,findings};
}
