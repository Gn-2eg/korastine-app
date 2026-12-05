import {validMetadata} from "./source-evidence.mjs";
const HOUR=3600000;
export function sameTvIdentity(row,prior){
 return !!row&&!!prior&&String(row.id)===String(prior.id)&&Number.isFinite(row.kick)&&row.kick===prior.kick&&row.lg===prior.lg&&row.home===prior.home&&row.away===prior.away;
}
export function mergeTvObservation(row,prior,detail,now=Date.now()){
 if(!row||!Number.isFinite(row.kick)||!row.home||!row.away||!row.lg)return null;
 if(!sameTvIdentity(row,prior))prior=null;
 const oldAt=prior?.fetchedAt;
 const validAt=at=>Number.isFinite(at)&&at>0&&at<=now+120000;
 const current=at=>validAt(at)&&(row.kick<now?Math.abs(at-row.kick)<=72*HOUR:now-at<=24*HOUR);
 const listingAt=row.listedAt;
 const fields={ch:[[detail?.ch,detail?.fetchedAt],[row.ch,listingAt],[prior?.ch,oldAt]],cm:[[detail?.cm,detail?.fetchedAt],[prior?.cm,oldAt]],venue:[[row.venue,listingAt],[prior?.venue,oldAt]]};
 const values={},timestamps=[];
 for(const [key,candidates] of Object.entries(fields)){
  const picked=candidates.find(([v,at])=>validMetadata(v)&&current(at));
  values[key]=picked?picked[0].trim():null;
  if(picked)timestamps.push(picked[1]);
 }
 // The legacy reader uses one observation timestamp. Use the oldest retained field,
 // not the latest request, so an unrelated refresh cannot rejuvenate stale data.
 const fetchedAt=timestamps.length?Math.min(...timestamps):validAt(detail?.fetchedAt)?detail.fetchedAt:null;
 if(!timestamps.length&&!fetchedAt)return null;
 return {id:row.id,lg:row.lg,kick:row.kick,home:row.home,away:row.away,...values,url:row.url,fetchedAt};
}
