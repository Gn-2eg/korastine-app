import {parseWinwinState} from "./winwin-enrichment.mjs";
const validId=v=>/^\d{1,18}$/.test(String(v??""));
const fields=["keyEvents","matchStatItems","matchLineups","provisionalMatchLineups","broadcastingChannels","referees","matchExtraDetails"];
export function publicMatchSummary(state,id){
 if(!validId(id)||!state||typeof state!=="object")return null;
 const found=Object.entries(state).filter(([k,v])=>k.includes("component-data-match-summary-section")&&v&&!Array.isArray(v)&&typeof v==="object"&&String(v.matchId)===String(id)&&v.match&&String(v.match.id)===String(id));
 if(found.length!==1)return null;
 const [,v]=found[0];
 const result={id:String(id),sections:{}};
 for(const k of fields)if(Object.hasOwn(v,k))result.sections[k]=v[k];
 return result;
}
export function parsePublicMatchSummary(html,id){return publicMatchSummary(parseWinwinState(html),id)}
export function describeSection(v){
 if(v===null||v===undefined)return {type:"empty",count:0};
 if(Array.isArray(v))return {type:"array",count:v.length,fields:[...new Set(v.slice(0,5).flatMap(x=>x&&typeof x==="object"?Object.keys(x):[]))].slice(0,30)};
 if(typeof v==="object")return {type:"object",count:Object.keys(v).length,fields:Object.keys(v).slice(0,30),children:Object.fromEntries(Object.entries(v).slice(0,12).map(([k,x])=>[k,Array.isArray(x)?{count:x.length,fields:[...new Set(x.slice(0,3).flatMap(a=>a&&typeof a==="object"?Object.keys(a):[]))].slice(0,20)}:x&&typeof x==="object"?{fields:Object.keys(x).slice(0,20)}:typeof x]))};
 return {type:typeof v,count:typeof v==="string"&&v.trim()?1:0};
}
