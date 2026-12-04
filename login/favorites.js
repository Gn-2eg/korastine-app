import CONFIG from "../admin/js/config.js";
import {readSession} from "./session.js";
import {createFavoriteStore} from "./favorites-store.js";
async function request(token,method,items,revision){
 const query=new URLSearchParams({select:"items,revision",...(method==="PATCH"?{revision:"eq."+revision}:{})});
 const response=await fetch(CONFIG.apiBase+"/rest/v1/korastine_favorites?"+query,{method,cache:"no-store",credentials:"omit",redirect:"error",headers:{apikey:CONFIG.publishableKey,Authorization:"Bearer "+token,Accept:"application/json",...(method!=="GET"?{"Content-Type":"application/json",Prefer:"return=representation"}:{})},...(method==="GET"?{}:{body:JSON.stringify({items,revision:revision+1})}),signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error("FAVORITES_HTTP_"+response.status);return response.json();
}
const store=createFavoriteStore({session:readSession,request,onChange:()=>window.dispatchEvent(new Event("ks-account-favorites"))});
window.KS_ACCOUNT_FAVORITES=store;
if(readSession()&&!readSession().recovery)store.load().catch(()=>{});
window.addEventListener("pageshow",e=>{if(e.persisted&&readSession()&&!readSession().recovery)store.load(true).catch(()=>{})});
