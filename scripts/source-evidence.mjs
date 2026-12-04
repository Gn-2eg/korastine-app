// Evidence-based metadata selection. No hard-coded global provider priority.
const providers=new Set(["espn","curva","btolat","winwin","fotmob","filgoal"]);
export const metadataFields=["venue","commentator","channel","referee"];
export const validMetadata=v=>typeof v==="string"&&v.trim().length>0&&v.length<=160&&!/[<>]/.test(v)&&!/^(?:unknown|tbd|tba|غير محدد|لا يوجد|غير متاح)$/i.test(v.trim());
export const metadataKey=v=>String(v??"").normalize("NFKD").replace(/\p{M}/gu,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
// Optional audited reliability: reference-labelled results, scoped to exact competition and field.
// A provider's own claim or repeated downloads are not evidence of accuracy.
export function auditReliability(samples){
 const seen=new Set(),out={};
 for(const s of samples??[]){
  if(!s||!providers.has(s.source)||!metadataFields.includes(s.field)||typeof s.comp!=="string"||!s.comp||typeof s.fixtureKey!=="string"||!s.fixtureKey||!validMetadata(s.observed)||!validMetadata(s.reference)||typeof s.referenceId!=="string"||!s.referenceId)continue;
  const k=JSON.stringify([s.comp,s.field,s.source,s.fixtureKey]);if(seen.has(k))continue;seen.add(k);
  const key=JSON.stringify([s.comp,s.field,s.source]),v=out[key]??{correct:0,total:0};v.total++;if(metadataKey(s.observed)===metadataKey(s.reference))v.correct++;out[key]=v;
 }
 return out;
}
export function chooseMetadata({comp,field,existing,existingSource,candidates=[],audit={}}){
 const preserve=validMetadata(existing),bySource=new Map(),groups=new Map();
 for(const c of candidates){
  if(!c||!providers.has(c.source)||!validMetadata(c.value))continue;
  const key=metadataKey(c.value);if(!key)continue;
  const values=bySource.get(c.source)??new Map();values.set(key,c.value.trim());bySource.set(c.source,values);
 }
 // Contradictory claims from one provider do not become extra votes.
 for(const [source,values] of bySource){
  if(values.size!==1)continue;
  const [key,value]=values.entries().next().value,g=groups.get(key)??{key,value,sources:[]};g.sources.push(source);groups.set(key,g);
 }
 const ranked=[...groups.values()].sort((a,b)=>b.sources.length-a.sources.length||a.key.localeCompare(b.key));
 const keep=reason=>({value:preserve?existing:undefined,sources:[],reason,changed:false});
 if(!ranked.length)return keep(bySource.size?"conflicting source claims":"no verified value");
 const top=ranked[0],second=ranked[1],oldKey=preserve?metadataKey(existing):null;
 const choose=(g,reason)=>({value:g.value,sources:[...g.sources].sort(),reason,changed:!preserve||oldKey!==g.key});
 if(preserve&&oldKey===top.key&&(!second||top.sources.length>second.sources.length))return {...choose(top,"existing value corroborated"),value:existing,changed:false};
 if(!preserve&&!second)return choose(top,top.sources.length>1?"multiple sources agree":"single matched source");
 // A consensus is evidence, not a guarantee. Require a strict lead and >=2 distinct providers.
 if(!preserve&&top.sources.length>=2&&top.sources.length>(second?.sources.length??0))return choose(top,"source consensus");
 // For disputed missing fields, use only sufficiently sampled reference-based accuracy, not invented scores.
 if(!preserve&&second){
  const quality=g=>Math.max(-1,...g.sources.map(s=>{const v=audit[JSON.stringify([comp,field,s])];return v&&Number.isInteger(v.total)&&Number.isInteger(v.correct)&&v.total>=20&&v.correct>=0&&v.correct<=v.total?v.correct/v.total:-1}));
  const q=ranked.map(g=>({g,q:quality(g)})).sort((a,b)=>b.q-a.q);
  if(q[0].q>=.9&&q.slice(1).every(x=>x.q>=0&&q[0].q-x.q>=.15))return choose(q[0].g,"audited field accuracy");
 }
 // For an empty field only, prefer an actual matched claim rather than an empty card.
 // Stable ordering is a tie-break, not a measured accuracy claim; keep conflicts in the internal audit.
 if(!preserve)return choose(top,"available matched source; unresolved conflict");
 // Broadcast regions/languages can legitimately differ, and an existing value may be untraceable.
 // Never silently replace conflicting existing metadata; record it for review.
 return keep("metadata conflict");
}
