import fs from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {mapping} from "./fetch-fotmob.mjs";
import {createPublicReader} from "./public-page-reader.mjs";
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
// Preserve previously verified records; a changed identity or result must not
// silently replace an archived result. Record conflicts for internal review.
export function mergeCurrentSeason(prior,current){
 if(!prior||prior.season!==current.season)return current;
 const teams={...prior.teams};
 for(const [id,names] of Object.entries(current.teams))teams[id]=[...new Set([...(teams[id]||[]),...names])];
 const merge=(older,newer)=>{const rows=new Map((older||[]).map(r=>[String(r[0]),r]));let conflicts=0;
 for(const row of newer||[]){const old=rows.get(String(row[0]));if(old&&old.slice(1).join("|")!==row.slice(1).join("|")){conflicts++;continue}if(!old)rows.set(String(row[0]),row)}
 return {rows:[...rows.values()],conflicts}};
 const m=merge(prior.matches,current.matches),f=merge(prior.fixtures,current.fixtures);
 return {...current,teams,matches:m.rows,fixtures:f.rows,conflicts:m.conflicts+f.conflicts};
}
export async function refresh({reader=createPublicReader(),root=".",targets=Object.keys(mapping),requireFresh=true}={}){
 const p=name=>root+"/"+name,read=async name=>{try{return JSON.parse(await fs.readFile(p(name),"utf8"))}catch{return null}};
 const write=async(name,data)=>{const file=p(name);await fs.writeFile(file+".tmp",JSON.stringify(data)+"\n");await fs.rename(file+".tmp",file)};
 const sources={},changes=new Map();let ok=0,added=0,conflicts=0,skipped=0;
 // Load all historical seasons even if only selected competitions are refreshed.
 for(const comp of Object.keys(mapping)){const old=await read("h2h-cache/"+comp+".json");if(Array.isArray(old)&&old.length)sources[comp]=old}
 for(const comp of [...new Set(targets)]){
  if(reader.refused){console.log("H2H_ACCESS_STOP");break}
  if(!mapping[comp])continue;
  const prior=sources[comp]||[];
  try{
   const current=normalizeHistory(await reader.league(mapping[comp]),comp);
   if(!Object.keys(current.teams).length)throw Error("empty team identities");
   const old=prior.find(s=>s.season===current.season),merged=mergeCurrentSeason(old,current);
   added+=merged.matches.length-(old?.matches?.length||0);conflicts+=merged.conflicts||0;
   const seasons=[merged,...prior.filter(s=>s.season!==current.season)];
   sources[comp]=seasons;changes.set(comp,seasons);ok++;
   console.log("H2H_VALIDATED",comp,seasons.map(s=>s.season+":"+s.matches.length).join(","));
  }catch(e){skipped++;console.log("H2H_SOURCE_SKIP",comp,e.message)}
 }
 if(!ok){
  console.log("H2H_REFRESH_DEFERRED",JSON.stringify({fresh:0,refused:reader.refused,skipped,previousFilesPreserved:true}));
  if(requireFresh)throw Error("No fresh H2H source; prior snapshots untouched");
  return {fresh:0,added:0,conflicts:0,skipped,refused:reader.refused};
 }
 const out=assemble(sources);
 // Guard both archived result rows and team IDs in existing published datasets.
 for(const [comp,data] of Object.entries(out)){
  const file="provider-data/h2h."+comp+".json",prior=await read(file);
  if(prior?.source==="FotMob"&&prior.competition===comp&&Array.isArray(prior.matches)){
   const next=new Map(data.matches.map(r=>[String(r[0]),r]));
   const lost=prior.matches.some(r=>!next.has(String(r[0]))||next.get(String(r[0])).slice(1,6).join("|")!==r.slice(1,6).join("|"));
   if(lost){delete out[comp];console.log("H2H_DATASET_RETAIN",comp,"old verified rows missing or changed");continue}
  }
 }
 await fs.mkdir(p("provider-data"),{recursive:true});await fs.mkdir(p("h2h-cache"),{recursive:true});
 for(const [comp,seasons] of changes)await write("h2h-cache/"+comp+".json",seasons);
 for(const [comp,data] of Object.entries(out))await write("provider-data/h2h."+comp+".json",data);
 const result={fresh:ok,added,conflicts,skipped,refused:reader.refused,datasetsWritten:Object.keys(out).length};
 console.log("H2H_PUBLIC_REFRESH",JSON.stringify(result));return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await refresh();
