import fs from "node:fs";
import {mapping} from "./fetch-fotmob.mjs";
import {createPublicReader} from "./public-page-reader.mjs";
import {pathToFileURL} from "node:url";
import {auditIdentity} from "./fixture-identity.mjs";
export function compareCounts(expected,observed){return [...expected].flatMap(([key,count])=>{const actual=observed.get(key)||0;return actual<count?[{key,expected:count,actual}]:[]})}
export function pendingName(n){return typeof n==="string"&&!/^bod[øo]\s*\/\s*glimt(?:\s+fk)?$/i.test(n.trim())&&(/\/|\bTBD\b|\bTBA\b|\bTBC\b|\b(?:Winner|Loser) of\b|^\s*(?:Winner|Loser)\s+(?:QF|SF|R16|R32|R64|Quarter[\s-]?final|Semi[\s-]?final|Match|Game)\s*[-#]?\s*\d+\s*$|^\s*(?:Opponents?\s+)?(?:to be confirmed|to be determined)\s*$/i.test(n))}
export function pendingOpponent(row){return [row?.home?.name,row?.away?.name].some(pendingName)}
export function addCount(map,key){map.set(key,(map.get(key)||0)+1)}
const dayKey=d=>new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
export async function audit(){
 process.env.TZ="Africa/Cairo";
 const now=new Date(),days=[],issues=[],warnings=[],observed=new Map(),expected=new Map(),covered=new Set(),failures=[],observedRows=[],expectedRows=[],pendingReference=[],pendingDisplayed=[];
 for(let offset=0;offset<=7;offset++){const d=new Date(now);d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);days.push(d)}
 const dateKeys=new Set(days.map(dayKey)),window={},storage={getItem:()=>null,setItem:()=>{}};
 const localFetch=async url=>{if(/^https?:/.test(url))throw Error("external disabled in offline render");try{return {ok:true,status:200,json:async()=>JSON.parse(fs.readFileSync(url,"utf8"))}}catch{return {ok:false,status:404,json:async()=>null}}};
 const L=new Function("window","localStorage","fetch",fs.readFileSync("live.js","utf8")+";return window.KS_LIVE")(window,storage,localFetch);
 if(L.COMPS.length!==37||new Set(L.COMPS.map(c=>c.id)).size!==37)issues.push("competition catalog is not 37 unique IDs");
 const localLogos=new Set(),unknown=new Set();
 for(const d of days){const key=dayKey(d),r=await L.loadDay(d,false),seen=new Set();
 for(const c of r.failed||[])warnings.push("Offline source unavailable: "+key+" "+c);
 for(const m of r.matches){if(dayKey(new Date(m.date))!==key)issues.push("Incorrect fixture day: "+key+" "+m.comp);const id=[m.comp,m.home,m.away,m.date].join("|");if(seen.has(id))issues.push("Duplicate "+id);seen.add(id);
 if(!["cancelled","pp","notneeded","abandoned"].includes(m.status)){const row={...m,day:key};if([m.home,m.away,m.homeRaw,m.awayRaw].some(pendingName))pendingDisplayed.push({comp:m.comp,day:key,home:m.homeRaw||m.home,away:m.awayRaw||m.away,date:m.date});else{addCount(observed,key+" "+m.comp);observedRows.push(row);}}
 for(const side of ["home","away"]){if([m[side],m[side+"Raw"]].some(pendingName))continue;const logo=m[side+"Logo"];if(!logo||logo===L.UNKNOWN_LOGO)unknown.add(m.comp+" "+m[side]);else if(/^(?:logos|lg)\//.test(logo))localLogos.add(logo)}
 }}
 for(const logo of localLogos)if(!fs.existsSync(logo)||fs.statSync(logo).size===0)issues.push("Missing local logo "+logo);
 for(const item of unknown)warnings.push("Unknown logo "+item);
 const entries=Object.entries(mapping),reader=createPublicReader();let cursor=0;
 await Promise.all(Array.from({length:1},async()=>{while(cursor<entries.length){const [key,m]=entries[cursor++],comp=key.startsWith("uefa.nations.")?"uefa.nations":key;try{
 if(reader.refused)throw Error("Source access refused; audit stopped");const data=await reader.league(m),d=data.details,rows=data.fixtures?.allMatches;if(d?.id!==m.id||d.country!==m.country||d.name!==m.name||d.selectedSeason!==d.latestSeason||!Array.isArray(rows))throw Error("identity or fixture payload invalid");
 const seen=new Set();for(const row of rows){const s=row.status||{},date=Date.parse(s.utcTime),id=String(row.id||"");if(!id||seen.has(id)||!Number.isFinite(date)||s.cancelled===true||!row.home?.id||!row.away?.id||row.home.id===row.away.id)continue;const day=dayKey(new Date(date));if(!dateKeys.has(day))continue;seen.add(id);if(pendingOpponent(row)){pendingReference.push({comp,day,home:row.home.name,away:row.away.name,date});warnings.push("Unresolved opponent, excluded from confirmed count: "+day+" "+comp+" "+row.home.name+" vs "+row.away.name);continue}addCount(expected,day+" "+comp);const score=/^(\d+)\s*-\s*(\d+)$/.exec(String(s.scoreStr||""));expectedRows.push({comp,day,date,home:row.home.name,away:row.away.name,status:s.finished===true?"ft":s.started===true?"live":"upcoming",hs:score?Number(score[1]):null,as:score?Number(score[2]):null})}covered.add(key);
 }catch(e){failures.push(key+": "+e.message)}}}));
 const discrepancies=compareCounts(expected,observed);for(const x of discrepancies)issues.push("Fixture count discrepancy (review source identity/schedule): "+x.key+" expected at least "+x.expected+", displayed "+x.actual);
 for(const f of failures)warnings.push("Independent source unavailable: "+f);
 if(!covered.size)issues.push("All independent comparisons failed; cannot establish coverage");
 const identity=auditIdentity(expectedRows,observedRows,(comp,name)=>L.teamIn(comp,name));
 for(const x of identity.officiallyResolved)console.log("OFFICIAL KICKOFF VERIFIED "+JSON.stringify(x));
 for(const x of identity.findings)console.log("IDENTITY DETAIL "+JSON.stringify(x));
 for(const x of identity.findings)warnings.push("Identity review: "+x.kind+" "+x.day+" "+x.comp+" "+x.home+" vs "+x.away);
 for(const x of pendingDisplayed)console.log("PENDING DISPLAYED "+JSON.stringify(x));
 const report={identity,pendingReference,pendingDisplayed,generatedAt:new Date().toISOString(),days:days.map(dayKey),catalog:L.COMPS.length,independentSources:covered.size,expectedPairs:expected.size,discrepancies,issues,warnings};
 fs.writeFileSync("guardian-report.json",JSON.stringify(report,null,2)+"\n");
 const md=["## KORASTINE Data Guardian", "Calendar: "+report.days[0]+" to "+report.days.at(-1),"Catalog: "+report.catalog+" | Verified independent league payloads: "+report.independentSources+"/"+entries.length,"Discrepancies: "+issues.length+" | Warnings: "+warnings.length,"Identity matches: "+identity.matched+"/"+identity.expected+" | Review findings: "+identity.findings.length+" (advisory only)","Pending opponents (not confirmed fixtures): reference "+pendingReference.length+" | displayed "+pendingDisplayed.length,"","### Discrepancies",...issues.map(x=>"- "+x),"","### Warnings",...warnings.slice(0,100).map(x=>"- "+x)].join("\n");
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,md+"\n");console.log(md);if(issues.length)process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await audit();
