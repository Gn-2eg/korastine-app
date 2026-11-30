import fs from "node:fs";
import {pathToFileURL} from "node:url";
const id=x=>typeof x==="string"&&/^\d+$/.test(x);
export function collectArchive(boards,prior,now=Date.now()){
 const teams={},all=new Map(),conflict=new Set(),coverage=new Set();
 function add(r){
  if(!Array.isArray(r)||r.length!==7||!id(r[0])||!Number.isFinite(r[1])||r[1]>=now||r[1]<now-6*366*86400000||!id(r[2])||!id(r[3])||r[2]===r[3]||![r[4],r[5]].every(n=>Number.isInteger(n)&&n>=0&&n<=99)||!/^([a-z0-9]+\.)*[a-z0-9]+$/.test(r[6]))return;
  const old=all.get(r[0]);if(old&&old.slice(1,6).join("|")!==r.slice(1,6).join("|"))conflict.add(r[0]);else if(!old)all.set(r[0],r);coverage.add(r[6]);
 }
 if(prior?.source==="ESPN"&&prior.competition==="archive"&&Array.isArray(prior.matches)){for(const r of prior.matches)add(r);for(const [i,n] of Object.entries(prior.teams||{}))if(id(i)&&Array.isArray(n))teams[i]=n.filter(x=>typeof x==="string")}
 for(const board of boards)for(const [comp,b] of Object.entries(board.boards||{}))for(const e of b.events||[]){
  const cs=e.competitions?.[0]?.competitors||[],h=cs.find(x=>x.homeAway==="home"),a=cs.find(x=>x.homeAway==="away"),hi=String(h?.team?.id||""),ai=String(a?.team?.id||"");
  if(!id(hi)||!id(ai)||hi===ai)continue;
  for(const [i,x] of [[hi,h],[ai,a]])if(typeof x.team.displayName==="string")teams[i]=[...new Set([...(teams[i]||[]),x.team.displayName])];
  const s=e.status?.type;if(s?.completed!==true||s.state!=="post"||!/^STATUS_(FULL_TIME|FINAL|FINAL_AET|FINAL_PEN|AFTER_EXTRA_TIME|FINAL_PENALTIES)$/.test(s.name))continue;
  if(!/^\d+$/.test(String(h.score))||!/^\d+$/.test(String(a.score)))continue;
  add([String(e.id||""),Date.parse(e.date),hi,ai,Number(h.score),Number(a.score),comp]);
 }
 return {source:"ESPN",version:1,competition:"archive",at:now,teams,coverage:[...coverage],matches:[...all.values()].filter(r=>!conflict.has(r[0])&&teams[r[2]]&&teams[r[3]]).sort((a,b)=>b[1]-a[1])};
}
export function refreshArchive(){
 const file="provider-data/h2h-archive.json";let prior;try{prior=JSON.parse(fs.readFileSync(file,"utf8"))}catch{}
 const boards=fs.readdirSync("scoreboards").filter(x=>/^\d{8}\.json$/.test(x)).map(x=>JSON.parse(fs.readFileSync("scoreboards/"+x,"utf8")));
 const data=collectArchive(boards,prior);if(!data.matches.length)throw Error("empty history archive");fs.writeFileSync(file+".tmp",JSON.stringify(data)+"\n");fs.renameSync(file+".tmp",file);console.log("H2H_ARCHIVE",data.matches.length,data.coverage.length);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)refreshArchive();
