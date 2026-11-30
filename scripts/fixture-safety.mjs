// Reject suspicious omissions and terminal-to-active regressions; keep old snapshot and its timestamp.
// An omission is NOT proof of cancellation. Explicit postponed/cancelled statuses are accepted.
export function assertSafeReplacement(previous,next,{id,status,retain=()=>true,terminal=()=>false,active=()=>false}){
 const before=Array.isArray(previous)?previous:[],after=Array.isArray(next)?next:null;
 if(!after)throw Error("invalid fixture list");
 const ids=new Map();
 for(const m of after){const k=String(id(m)??"");if(!k||ids.has(k))throw Error("invalid or duplicate fixture ID "+k);ids.set(k,m)}
 for(const m of before){if(!retain(m))continue;const k=String(id(m)??""),n=ids.get(k);if(!n)throw Error("unexplained omission "+k);if(terminal(status(m))&&active(status(n)))throw Error("terminal status regression "+k)}
 return next;
}
export function repairTargets(discrepancies,allowed,now=Date.now()){
 const regional=new Set(),boards=new Set(),skipped=[];
 const localDay=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(now));
 const from=Date.parse(localDay+"T00:00Z"), regionalIds=new Set(["egy","egylc","egycup","egysuper","tur.1","uae","usa.1"]);
 for(const row of discrepancies||[]){const match=/^(\d{4}-\d{2}-\d{2}) ([a-z0-9.]+)$/.exec(row?.key||"");if(!match)continue;const [,day,comp]=match,t=Date.parse(day+"T00:00Z");if(!Number.isFinite(t)||t<from||t>from+7*86400000)continue;
 if(regionalIds.has(comp))regional.add(comp);
 if(allowed.has(comp)){for(const offset of [-1,0])boards.add(new Date(t+offset*86400000).toISOString().slice(0,10).replaceAll("-","")+"|"+comp)}
 else if(!regionalIds.has(comp))skipped.push(row.key);
 }
 return {regional:[...regional],boards:[...boards],skipped};
}
