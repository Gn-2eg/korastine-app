import CONFIG from "../admin/js/config.js";
import {readSession} from "./session.js";
const PAGE=100,MAX=1000;
const validScore=n=>Number.isInteger(n)&&n>=0&&n<=20;
export function activeToken(){const s=readSession();return s&&!s.recovery?s.token:null}
async function api(path,token,body){
 if(!token||activeToken()!==token)throw Error("SESSION_REQUIRED");
 const r=await fetch(CONFIG.apiBase+"/rest/v1/"+path,{method:body===undefined?"GET":"POST",credentials:"omit",cache:"no-store",redirect:"error",headers:{apikey:CONFIG.publishableKey,Authorization:"Bearer "+token,Accept:"application/json",...(body===undefined?{}:{"Content-Type":"application/json"})},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error("API_"+r.status);
 const text=await r.text();if(activeToken()!==token)throw Error("SESSION_CHANGED");
 return text?JSON.parse(text):null;
}
export function dayRange(offset,now=new Date()){
 const d=new Date(now);d.setHours(0,0,0,0);d.setDate(d.getDate()+offset);const end=new Date(d);end.setDate(end.getDate()+1);
 return [d.toISOString(),end.toISOString()];
}
export function isOpen(f,now=Date.now()){const observed=Date.parse(f.observed_at),lock=Date.parse(f.lock_at);return f.status==="upcoming"&&Number.isFinite(observed)&&observed<=now+120000&&now-observed<=2700000&&Number.isFinite(lock)&&lock>now}
export function pickBody(key,outcome,h,a){
 if(typeof key!=="string"||!/^(international|regional):[a-z0-9._-]{1,40}:[0-9]{1,20}$/.test(key)||!["home","away","draw"].includes(outcome)||(h===null)!==(a===null)||h!==null&&(!validScore(h)||!validScore(a)||outcome!==(h>a?"home":h<a?"away":"draw")))throw Error("INVALID_PICK");
 return {p_key:key,p_outcome:outcome,p_home:h,p_away:a};
}
async function pageRows(table,params,token){
 const out=[];
 for(let i=0;i<MAX;i+=PAGE){const q=new URLSearchParams(params);q.set("limit",String(PAGE));q.set("offset",String(i));const rows=await api(table+"?"+q,token);if(!Array.isArray(rows)||rows.length>PAGE)throw Error("INVALID_RESPONSE");out.push(...rows);if(rows.length<PAGE)return out}
 throw Error("TOO_MANY_ROWS");
}
export async function loadAccountPredictions(offset,token=activeToken()){
 const [start,end]=dayRange(offset);
 const query=new URLSearchParams({select:"fixture_key,competition,home_name,away_name,kickoff,lock_at,observed_at,status,home_goals,away_goals,confirmed_final",order:"kickoff.asc,fixture_key.asc"});
 query.append("kickoff","gte."+start);query.append("kickoff","lt."+end);
 const [fixtures,picks,profiles]=await Promise.all([
 pageRows("korastine_prediction_fixtures",query,token),
 pageRows("korastine_account_predictions",{select:"fixture_key,outcome,home_score,away_score,points,settled_at",order:"fixture_key.asc"},token),
 api("profiles?select=display_name,xp&limit=1",token)]);
 if(!Array.isArray(profiles)||profiles.length!==1||!Number.isInteger(profiles[0].xp)||profiles[0].xp<0)throw Error("PROFILE_UNAVAILABLE");
 return {fixtures,picks,profile:profiles[0]};
}
export function submitPick(key,outcome,h,a,token=activeToken()){return api("rpc/korastine_save_account_pick",token,pickBody(key,outcome,h,a))}

export async function loadLeaderboard(token=activeToken()){
 const result=await api("rpc/korastine_account_leaderboard",token,{});
 function valid(r){return r&&Number.isSafeInteger(r.rank)&&r.rank>=1&&typeof r.name==="string"&&r.name.length<=150&&Number.isSafeInteger(r.xp)&&r.xp>=0&&typeof r.me==="boolean"}
 if(!result||!Array.isArray(result.top)||result.top.length>50||!result.top.every(valid)||!Number.isSafeInteger(result.total)||result.total<result.top.length||result.me!==null&&(!valid(result.me)||!result.me.me))throw Error("INVALID_LEADERBOARD");
 return {top:result.top,me:result.me,total:result.total};
}
