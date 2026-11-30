import fs from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {mapping} from "./fetch-fotmob.mjs";
const keyId=v=>/^\d+$/.test(String(v||""))?String(v):"";
const label=v=>typeof v==="string"?v.trim().slice(0,120):"";
const seasonOk=v=>typeof v==="string"&&/^\d{4}(?:\/\d{4}| [\p{L}\p{M} .,'’/-]{1,80})?$/u.test(v);
export function normalizeHistory(raw,comp,requested=null,now=Date.now()){
 const m=mapping[comp],d=raw?.details,fixtures=raw?.fixtures?.allMatches;
 if(!m||d?.id!==m.id||d.country!==m.country||d.name!==m.name||!seasonOk(d.selectedSeason)||d.selectedSeason!==(requested||d.latestSeason)||!Array.isArray(fixtures))throw Error("competition/season identity");
 const teams={},matches=[],fixtureRows=[],seen=new Set();
 for(const f of fixtures){const id=keyId(f?.id),h=keyId(f?.home?.id),a=keyId(f?.away?.id),hn=label(f?.home?.name),an=label(f?.away?.name),s=f?.status||{},date=Date.parse(s.utcTime);
 if(!id||!h||!a||h===a||!hn||!an||!Number.isFinite(date))continue;
 for(const [i,n] of [[h,hn],[a,an]]){const names=teams[i]||(teams[i]=[]);if(!names.includes(n))names.push(n)}
 fixtureRows.push([id,date,h,a]);
 if(seen.has(id)||s.finished!==true||s.cancelled===true||s.awarded===true||date>=now)continue;
 const score=/^(\d+)\s*-\s*(\d+)$/.exec(String(s.scoreStr||""));if(!score)continue;const hs=Number(score[1]),as=Number(score[2]);if(!Number.isInteger(hs)||!Number.isInteger(as)||hs>99||as>99)continue;
 seen.add(id);matches.push([id,date,h,a,hs,as,comp]);
 }
 return {season:d.selectedSeason,teams,matches,fixtures:fixtureRows,at:now,available:(Array.isArray(raw.allAvailableSeasons)?raw.allAvailableSeasons:[]).filter(seasonOk)};
}
async function request(m,season){const url=new URL("https://www.fotmob.com/api/data/leagues");url.searchParams.set("id",String(m.id));if(season)url.searchParams.set("season",season);const r=await fetch(url,{headers:{accept:"application/json"},signal:AbortSignal.timeout(12000),redirect:"error"});if(!r.ok||!(r.headers.get("content-type")||"").includes("json"))throw Error("HTTP "+r.status);return r.json()}
export function assemble(sources){
 const all=new Map(),conflicts=new Set(),groups={};
 for(const [comp,seasons] of Object.entries(sources)){
 const group=comp.startsWith("uefa.nations.")?"uefa.nations":comp,g=groups[group]||(groups[group]={teams:{},coverage:[],fixtures:[]});
 for(const s of seasons){g.coverage.push({competition:comp,season:s.season});if(Array.isArray(s.fixtures))g.fixtures.push(...s.fixtures);for(const [id,names] of Object.entries(s.teams)){g.teams[id]=[...new Set([...(g.teams[id]||[]),...names])]}
 for(const row of s.matches){const old=all.get(row[0]);if(old&&old.slice(1,6).join("|")!==row.slice(1,6).join("|"))conflicts.add(row[0]);else if(!old)all.set(row[0],row)}
 }}
 const friendly={teams:{},coverage:[],fixtures:[]};
 for(const [comp,g] of Object.entries(groups))if(/^(fifa\.world(?:q\.[a-z]+)?|caf\.nations|uefa\.euro|afc\.asian\.cup|arab\.cup|conmebol\.america|uefa\.nations)$/.test(comp)){
  friendly.coverage.push(...g.coverage);for(const [id,names] of Object.entries(g.teams))friendly.teams[id]=[...new Set([...(friendly.teams[id]||[]),...names])];
 }
 groups["fifa.friendly"]=friendly;
 const rows=[...all.values()].filter(r=>!conflicts.has(r[0])).sort((a,b)=>b[1]-a[1]);
 return Object.fromEntries(Object.entries(groups).map(([comp,g])=>[comp,{source:"FotMob",version:1,competition:comp,at:Date.now(),coverage:g.coverage,teams:g.teams,fixtures:[...new Map(g.fixtures.map(r=>[r[0],r])).values()],matches:rows.filter(r=>g.teams[r[2]]&&g.teams[r[3]])}]));
}
export async function refresh(){
 await fs.mkdir("provider-data",{recursive:true});await fs.mkdir("h2h-cache",{recursive:true});
 const sources={};let cursor=0,ok=0;const entries=Object.entries(mapping);
 await Promise.all(Array.from({length:3},async()=>{while(cursor<entries.length){const [comp,m]=entries[cursor++],file="h2h-cache/"+comp+".json";let prior=[];try{prior=JSON.parse(await fs.readFile(file,"utf8"));if(!Array.isArray(prior))prior=[]}catch{}
 let seasons=[];
 try{const current=normalizeHistory(await request(m),comp);if(!Object.keys(current.teams).length)throw Error("empty team identities");seasons.push(current);ok++;
 const i=current.available.indexOf(current.season),past=i>=0?current.available.slice(i+1,i+6):[];
 for(const previous of past){try{const cached=prior.find(s=>s.season===previous&&s.matches?.length&&s.teams&&Array.isArray(s.fixtures));seasons.push(cached||normalizeHistory(await request(m,previous),comp,previous))}catch(e){console.log("H2H_HISTORY_SKIP",comp,previous,e.message)}}
 for(const p of prior)if(p.season!==current.season&&!seasons.some(s=>s.season===p.season)&&seasons.length<6)seasons.push(p);
 await fs.writeFile(file,JSON.stringify(seasons)+"\n");console.log("H2H_VALIDATED",comp,seasons.map(s=>s.season+":"+s.matches.length).join(","));
 }catch(e){console.log("H2H_SOURCE_SKIP",comp,e.message);seasons=prior}
 if(seasons.length)sources[comp]=seasons;
 }}));
 if(!ok)throw Error("all H2H sources unavailable");
 const out=assemble(sources);for(const [comp,data] of Object.entries(out)){const path="provider-data/h2h."+comp+".json";await fs.writeFile(path+".tmp",JSON.stringify(data)+"\n");await fs.rename(path+".tmp",path)}
 console.log("H2H_COVERAGE",Object.keys(out).length,"competition datasets;",ok,"fresh sources");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await refresh();
