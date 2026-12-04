import {chooseMetadata,metadataFields,validMetadata} from "./source-evidence.mjs";
// Enrichment only: never create a fixture or change its identity, score or kickoff.
const clean=s=>String(s??"").normalize("NFKD").replace(/\p{M}/gu,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const groups={
 egylc:[["Pyramids","Pyramids FC","بيراميدز"],["Modern Sport FC","Modern Sport","Future FC","مودرن سبورت"],["Ceramica Cleopatra","سيراميكا كليوباترا"],["Ghazl Al Mahalla","Ghazl El Mahalla","Ghazl El Mehalla","غزل المحلة"]],
 "caf.confed":[["CR Bélouizdad","CR Belouizdad","شباب بلوزداد"],["AS Douanes","Douanes","الجمارك"]]
};
const canonicalComp=s=>({"egycap":"egylc","كأس الرابطة المصرية":"egylc","كأس عاصمة مصر":"egylc","الدوري المصري":"egy","الدوري المصري الممتاز":"egy","كأس مصر":"egycup","كأس السوبر المصري":"egysuper","كأس الكونفيدرالية الأفريقية":"caf.confed","كأس الكونفيدرالية الإفريقية":"caf.confed"}[s]??s);
function team(comp,name){
 const n=clean(name);if(!n||/^(tbd|tba|tbc|unknown|غير محدد)$/.test(n))return null;
 const group=(groups[comp]??[]).find(g=>g.some(x=>clean(x)===n));
 return group?clean(group[0]):n;
}
export function sameFixtureIdentity(a,b){
 const comp=canonicalComp(a.comp);
 return comp===canonicalComp(b.comp)&&Number.isFinite(a.date)&&Number.isFinite(b.date)&&a.date===b.date&&team(comp,a.home)&&team(comp,a.away)&&team(comp,a.home)===team(comp,b.home)&&team(comp,a.away)===team(comp,b.away);
}
const valid=v=>typeof v==="string"&&v.trim().length>0&&v.length<=160&&!/[<>]/.test(v)&&!/^(?:unknown|tbd|غير محدد|لا يوجد)$/i.test(v.trim());
export function enrichExisting(fixtures,observations,{audit={}}={}){
 const rows=fixtures.map(m=>({...m})),review=[],filled=[];
 const candidates=new Map();
 for(const obs of observations){
  if(!["btolat","winwin","espn","curva","fotmob","filgoal"].includes(obs.source))continue;
  const hits=rows.map((row,i)=>sameFixtureIdentity(row,obs)?i:-1).filter(i=>i>=0);
  if(hits.length!==1){review.push({source:obs.source,id:obs.id,reason:hits.length?"ambiguous fixture":"unmatched fixture"});continue;}
  const i=hits[0],row=rows[i];
  if(row.status==="ft"&&Number.isInteger(obs.hs)&&Number.isInteger(obs.as)&&(obs.hs!==row.hs||obs.as!==row.as)){review.push({source:obs.source,id:obs.id,reason:"score conflict"});continue}
  for(const field of metadataFields){
   if(!validMetadata(obs[field]))continue;
   const key=i+"|"+field,arr=candidates.get(key)??[];
   arr.push({source:obs.source,value:obs[field].trim(),i,field});candidates.set(key,arr);
  }
 }
 for(const arr of candidates.values()){
  const {i,field}=arr[0],row=rows[i];
  const choice=chooseMetadata({comp:canonicalComp(row.comp),field,existing:row[field],existingSource:row.source,candidates:arr,audit});
  if(choice.reason==="metadata conflict"||choice.reason==="conflicting source claims")review.push({id:row.sourceId??row.eid,field,reason:choice.reason});
  if(choice.changed){row[field]=choice.value;filled.push({id:row.sourceId??row.eid,field,sources:choice.sources,reason:choice.reason})}
 }
 return {rows,review,filled};
}

export function retainVerifiedMetadata(fresh,prior){
 const byId=new Map((prior??[]).map(x=>[x.sourceId,x]));
 return fresh.map(m=>{
  const old=byId.get(m.sourceId);
  if(!old||!sameFixtureIdentity(m,old)||m.providerHomeId!==old.providerHomeId||m.providerAwayId!==old.providerAwayId)return m;
  const next={...m};
  for(const field of ["venue","commentator","channel","referee"])if(!valid(next[field])&&valid(old[field]))next[field]=old[field];
  if(m.status==="ft"&&old.status==="ft"&&m.hs===old.hs&&m.as===old.as&&/^\d{1,18}$/.test(String(old.lineupRef??""))&&String(m.fotmobId)===String(old.lineupRef))next.lineupRef=String(old.lineupRef);
  return next;
 });
}
