// Store only independently matched, complete lineups. No invented positions, formations or ratings.
import fs from "node:fs/promises";
import path from "node:path";
import {sameFixtureIdentity} from "./complementary-enrichment.mjs";
const id=v=>/^\d{1,18}$/.test(String(v??""));
const name=v=>typeof v==="string"&&v.trim().length>0&&v.length<=120&&!/[<>]/.test(v);
export function verifiedLineup(fixtures,obs){
 if(obs?.source!=="btolat"||!id(obs.id)||!obs.lineup)return null;
 const hits=fixtures.filter(m=>sameFixtureIdentity(m,obs));
 if(hits.length!==1)return null;
 const m=hits[0];
 if(m.status!=="ft"||!Number.isInteger(m.hs)||!Number.isInteger(m.as)||m.hs<0||m.as<0||!id(m.fotmobId)||m.sourceId!=="fotmob:"+m.fotmobId||!id(m.providerHomeId)||!id(m.providerAwayId)||m.providerHomeId===m.providerAwayId)return null;
 const sides=["home","away"].map(side=>obs.lineup[side]);
 if(sides.some((v,i)=>!v||!id(v.id)||v.name!==obs[i===0?"home":"away"]||!Array.isArray(v.starters)||v.starters.length!==11||!Array.isArray(v.substitutes)||v.substitutes.length>20)||sides[0].id===sides[1].id)return null;
 const players=sides.flatMap(s=>[...s.starters,...s.substitutes]);
 if(players.some(p=>!id(p?.id)||!name(p.name)||!Number.isInteger(p.number)||p.number<0||p.number>999)||new Set(players.map(p=>String(p.id))).size!==players.length)return null;
 const roster=s=>({starters:s.starters.map(p=>({id:String(p.id),name:p.name,n:p.number})),bench:s.substitutes.map(p=>({id:String(p.id),name:p.name,n:p.number}))});
 return {version:1,id:String(m.fotmobId),comp:m.comp,date:m.date,hs:m.hs,as:m.as,home:m.home,away:m.away,homeId:String(m.providerHomeId),awayId:String(m.providerAwayId),teams:{home:roster(sides[0]),away:roster(sides[1])}};
}
export async function saveVerifiedLineups(competitions,lineups,dir="provider-data/lineups"){
 const all=Object.values(competitions).flatMap(c=>c.matches??[]),saved=[];
 for(const observation of lineups){
  const data=verifiedLineup(all,observation);if(!data)continue;
  await fs.mkdir(dir,{recursive:true});
  const file=path.join(dir,data.id+".json"),tmp=file+".tmp";
  await fs.writeFile(tmp,JSON.stringify(data)+"\n");await fs.rename(tmp,file);
  const row=all.find(m=>m.comp===data.comp&&String(m.fotmobId)===data.id&&m.date===data.date);
  row.lineupRef=data.id;saved.push(data.id);
 }
 return saved;
}
