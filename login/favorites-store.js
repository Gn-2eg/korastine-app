// Account data never falls back to another user's or guest storage.
export function cleanFavorites(items){
 if(!Array.isArray(items)||items.length>100)throw Error("FAVORITES_LIMIT");
 const seen=new Set(),safe=[];
 for(const v of items){
  if(!v||typeof v!=="object"||typeof v.k!=="string"||!v.k.trim()||v.k.length>180||["__proto__","constructor","prototype"].includes(v.k)||seen.has(v.k)||typeof v.n!=="string"||!v.n.trim()||v.n.length>150)throw Error("FAVORITE_INVALID");
  const text=(x,max)=>typeof x==="string"&&x.length<=max?x:"";
  const l=text(v.l,600),logo=/^(?:logos\/|lg\/)[a-zA-Z0-9_./%()-]+$/.test(l)&&!l.includes("..")?l:"";
  safe.push({k:v.k,n:v.n,e:text(v.e,150),c:text(v.c,80),id:text(String(v.id??""),80),l:logo,a:[...new Set([v.k,...(Array.isArray(v.a)?v.a.filter(x=>typeof x==="string"&&x.length<=180).slice(0,20):[])])]});
  seen.add(v.k);
 }
 if(new TextEncoder().encode(JSON.stringify(safe)).length>55000)throw Error("FAVORITES_LIMIT");
 return safe;
}
export function createFavoriteStore({session,request,onChange=()=>{}}){
 let token=null,items=[],revision=0,state="guest",generation=0,task=null;
 const active=()=>{const s=session();return s&&!s.recovery?s.token:null};
 function align(){const t=active();if(t!==token){generation++;token=t;items=[];revision=0;state=t?"loading":"guest";task=null}return t}
 function notify(){onChange()}
 function snapshot(){align();return {state,items:items.map(x=>({...x,a:[...x.a]})),revision}}
 async function load(force=false){
  const t=align();if(!t)return snapshot();if(task)return task;if(!force&&state==="ready")return snapshot();if(state==="saving")return snapshot();
  const g=++generation;state="loading";
  task=(async()=>{try{const rows=await request(t,"GET");if(g!==generation||active()!==t)return snapshot();if(!Array.isArray(rows)||rows.length>1)throw Error("FAVORITES_RESPONSE");const row=rows[0];if(row&&(!Number.isInteger(row.revision)||row.revision<1))throw Error("FAVORITES_RESPONSE");items=cleanFavorites(row?.items||[]);revision=row?.revision||0;state="ready";return snapshot()}catch(e){if(g===generation&&active()===t)state="error";throw e}finally{if(g===generation){task=null;notify()}}})();
  return task;
 }
 async function save(next){
  const t=align();if(!t||state!=="ready"||task)throw Error("FAVORITES_NOT_READY");
  const value=cleanFavorites(next),expected=revision,g=++generation;state="saving";
  try{const rows=await request(t,expected?"PATCH":"POST",value,expected);if(active()!==t||g!==generation)throw Error("ACCOUNT_CHANGED");if(!Array.isArray(rows)||rows.length!==1||rows[0].revision!==expected+1)throw Error("FAVORITES_CONFLICT");items=cleanFavorites(rows[0].items);revision=rows[0].revision;state="ready";return snapshot()}catch(e){if(g===generation&&active()===t)state="error";throw e}finally{if(g===generation)notify()}
 }
 return {snapshot,load,save};
}
