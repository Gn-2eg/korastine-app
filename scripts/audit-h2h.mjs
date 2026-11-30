import fs from "node:fs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
const source=fs.readFileSync("mc.js","utf8"),live=fs.readFileSync("live.js","utf8");
export async function audit(output="h2h-coverage-report.json"){
 process.env.TZ="Africa/Cairo";
 const w={},files=new Map(),storage={getItem:()=>null,setItem:()=>{}};
 const load=p=>{if(!files.has(p)){try{files.set(p,JSON.parse(fs.readFileSync(p,"utf8")))}catch{files.set(p,null)}}return files.get(p)};
 const fetchLocal=async p=>{if(/^https?:/.test(p))throw Error("external disabled");const j=load(p);return {ok:j!==null,status:j===null?404:200,json:async()=>j}};
 const L=new Function("window","localStorage","fetch",live+";return window.KS_LIVE")(w,storage,fetchLocal);
 const select=new Function("window",source.slice(source.indexOf("  function ratingTeamKey("),source.indexOf("  function chooseMatchRatings("))+source.slice(source.indexOf("  function h2hTeamKey("),source.indexOf("  function h2hRead("))+";return {select:h2hSelect,pairSelect:h2hPairSelect,best:h2hBest,key:h2hFixtureKey}")(w);
 assert.equal(new Set(L.COMPS.map(c=>c.id)).size,37);
 const stats=Object.fromEntries(L.COMPS.map(c=>[c.id,{competition:c.id,name:c.name,dataset:!!load("provider-data/h2h."+c.id+".json"),matches:0,history:0,archive:0,partial:0,noHistory:0,unresolved:0,noDataset:0,calendarFailures:0,excluded:0}]));
 const missing=[],targets=[],seen=new Set(),archive=load("provider-data/h2h-archive.json"),now=new Date(),days=[],regressions=[];
 for(let offset=-30;offset<=30;offset++){
  const d=new Date(now);d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);days.push(L.dkey(d));const result=await L.loadDay(d,false);
  for(const id of result.failed||[])if(stats[id])stats[id].calendarFailures++;
  for(const m of result.matches){
   const s=stats[m.comp];if(!s)continue;
   const key=[m.comp,m.date,m.homeRaw||m.home,m.awayRaw||m.away].join("|");if(seen.has(key))continue;seen.add(key);
   if(/(?:cancelled|abandoned|notneeded|pp)/.test(m.status)||[m.home,m.away].some(n=>/\/|\bTBD\b|\bTBA\b|Winner of/i.test(n||""))){s.excluded++;continue}
   s.matches++;const data=load("provider-data/h2h."+m.comp+".json"),primary=select.select(data,m),backup=(!primary||primary.rows.length<5)&&archive?select.select(archive,m):null,pair=select.pairSelect(load("provider-data/h2h-pairs."+m.comp+".json"),m);
   const r=primary?.rows.length===5?primary:select.best(select.best(primary,backup),pair);
   if(!r||r.rows.length<5)targets.push({key:select.key(m),comp:m.comp,date:m.date,home:m.homeRaw||m.home,away:m.awayRaw||m.away,source:m.source,eid:m.eid||null,sourceId:m.sourceId||null,fotmobId:m.fotmobId||null,homeId:m.homeId||null,awayId:m.awayId||null,providerHomeId:primary?.h||m.providerHomeId||null,providerAwayId:primary?.a||m.providerAwayId||null,count:r?.rows.length||0,checked:!!pair?.checked});
   if(r?.rows.length){s.history++;if(r===backup)s.archive++;if(r.rows.length<5)s.partial++;for(const row of r.rows){if(!(row[1]<m.date&&row[1]<Date.now()))regressions.push(key+" future/current result");if(!((row[2]===r.h&&row[3]===r.a)||(row[2]===r.a&&row[3]===r.h)))regressions.push(key+" mismatched pair")}}
   else{const reason=!data?"noDataset":!primary&&!backup?"unresolved":"noHistory";s[reason]++;missing.push({key,comp:m.comp,date:new Date(m.date).toISOString(),home:m.homeRaw||m.home,away:m.awayRaw||m.away,source:m.source,reason})}
  }
 }
 const rows=Object.values(stats),total=Object.fromEntries(["matches","history","archive","partial","noHistory","unresolved","noDataset","calendarFailures","excluded"].map(k=>[k,rows.reduce((n,r)=>n+r[k],0)]));
 const report={at:new Date().toISOString(),days,catalog:rows.length,datasets:rows.filter(r=>r.dataset).length,total,competitions:rows,missing,targets,regressions};
 fs.writeFileSync(output,JSON.stringify(report,null,2)+"\n");
 const md=["## H2H coverage — "+output,"61 days | "+report.datasets+"/"+report.catalog+" datasets | "+total.history+"/"+total.matches+" matches with verified history","", "| Competition | Matches | History | Fallback | <5 meetings | No history | Unresolved | No dataset | Calendar failures |","|---|---:|---:|---:|---:|---:|---:|---:|---:|",...rows.map(r=>"| "+r.competition+" | "+[r.matches,r.history,r.archive,r.partial,r.noHistory,r.unresolved,r.noDataset,r.calendarFailures].join(" | ")+" |"),"", "Unresolved or unavailable is not proof that the clubs never met."].join("\n");
 console.log(md);console.log("H2H_AUDIT_TOTAL",JSON.stringify(total));if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,md+"\n");
 assert.equal(regressions.length,0);assert.ok(total.matches>0);return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await audit(process.argv[2]);
