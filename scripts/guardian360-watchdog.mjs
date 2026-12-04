// QA-only pure watchdog and lifecycle logic. No network, credentials, database writes or external alerts.
export function heartbeat({now,latestReceivedAt,maxAgeMs=120*60*1000}) {
  if(!Number.isFinite(now)||!Number.isFinite(maxAgeMs)||maxAgeMs<=0)throw new Error("Invalid watchdog clock");
  if(latestReceivedAt==null)return {state:"missing",finding:{id:"KS-WATCHDOG-HEARTBEAT",severity:"critical",code:"WATCHDOG",message:"No persisted Guardian scan has been received"}};
  const t=Date.parse(latestReceivedAt);
  if(!Number.isFinite(t)||t>now+5*60*1000)return {state:"unknown",finding:{id:"KS-WATCHDOG-HEARTBEAT",severity:"warning",code:"WATCHDOG",message:"Guardian heartbeat timestamp is invalid"}};
  const ageMs=Math.max(0,now-t);
  return ageMs>maxAgeMs?{state:"stale",ageMs,finding:{id:"KS-WATCHDOG-HEARTBEAT",severity:"critical",code:"WATCHDOG",message:"Guardian scan heartbeat exceeded the allowed interval"}}:{state:"healthy",ageMs,finding:null};
}
export function reconcile({previous={},findings,scope,observedAt,complete=false}) {
  if(!["scan","watchdog"].includes(scope)||!Number.isFinite(observedAt)||!Array.isArray(findings))throw new Error("Invalid observation");
  const old=previous.lastByScope?.[scope];
  if(Number.isFinite(old)&&observedAt<=old)return {state:previous,events:[]};
  const issues={...(previous.issues||{})},events=[],seen=new Set();
  const ranks={info:0,warning:1,error:2,critical:3};
  for(const f of findings){
    if(!f||typeof f.id!=="string"||!/^KS-[A-Z]+-[A-Za-z0-9-]+$/.test(f.id)||!Object.hasOwn(ranks,f.severity)||typeof f.code!=="string"||seen.has(f.id))throw new Error("Invalid or duplicate finding");
    seen.add(f.id);const key=scope+":"+f.id,p=issues[key];
    const active=p?.status==="open",escalated=active&&ranks[f.severity]>ranks[p.severity];
    const type=!active?(p?"reopened":"opened"):escalated?"escalated":null;
    issues[key]={id:f.id,code:f.code,scope,severity:f.severity,status:"open",firstSeen:p?.firstSeen??observedAt,lastSeen:observedAt,openedAt:active?p.openedAt:observedAt,resolvedAt:null,occurrences:(p?.occurrences??0)+1,peakSeverity:active&&ranks[p.peakSeverity]>ranks[f.severity]?p.peakSeverity:f.severity};
    if(type&&(!escalated||ranks[f.severity]>ranks[p.peakSeverity]))events.push({type,key,at:observedAt,notify:ranks[f.severity]>=1});
  }
  if(complete)for(const [key,p] of Object.entries(issues))if(p.scope===scope&&p.status==="open"&&!seen.has(p.id)){issues[key]={...p,status:"resolved",resolvedAt:observedAt};events.push({type:"resolved",key,at:observedAt,notify:false});}
  return {state:{issues,lastByScope:{...previous.lastByScope,[scope]:observedAt}},events};
}
function selfTest(){
  const check=(v,m)=>{if(!v)throw new Error(m)};
  const t=1800000000000,stamp=new Date(t-1000).toISOString();
  check(heartbeat({now:t,latestReceivedAt:stamp}).state==="healthy","fresh");
  check(heartbeat({now:t,latestReceivedAt:null}).state==="missing","missing");
  check(heartbeat({now:t,latestReceivedAt:new Date(t-7200001).toISOString()}).state==="stale","stale");
  check(heartbeat({now:t,latestReceivedAt:"bad"}).state==="unknown","invalid");
  check(heartbeat({now:t,latestReceivedAt:new Date(t+300001).toISOString()}).state==="unknown","future");
  const f={id:"KS-FRESHNESS-abc",code:"FRESHNESS",severity:"warning"},key="scan:"+f.id;
  let r=reconcile({findings:[f],scope:"scan",observedAt:t,complete:true});check(r.events[0].notify,"initial notification");
  r=reconcile({previous:r.state,findings:[f],scope:"scan",observedAt:t+1,complete:true});check(r.events.length===0&&r.state.issues[key].occurrences===2,"dedupe");
  const replay=reconcile({previous:r.state,findings:[],scope:"scan",observedAt:t+1,complete:true});check(replay.events.length===0&&replay.state.issues[key].status==="open","replay");
  r=reconcile({previous:r.state,findings:[],scope:"scan",observedAt:t+2,complete:false});check(r.state.issues[key].status==="open","incomplete scan");
  r=reconcile({previous:r.state,findings:[{...f,severity:"critical"}],scope:"scan",observedAt:t+3,complete:true});check(r.events[0].type==="escalated"&&r.events[0].notify,"escalation");
  r=reconcile({previous:r.state,findings:[f],scope:"scan",observedAt:t+4,complete:true});
  r=reconcile({previous:r.state,findings:[{...f,severity:"critical"}],scope:"scan",observedAt:t+5,complete:true});check(r.events.length===0,"severity oscillation");
  r=reconcile({previous:r.state,findings:[],scope:"watchdog",observedAt:t+6,complete:true});check(r.state.issues[key].status==="open","scope isolation");
  r=reconcile({previous:r.state,findings:[],scope:"scan",observedAt:t+7,complete:true});check(r.events[0].type==="resolved","resolution");
  r=reconcile({previous:r.state,findings:[f],scope:"scan",observedAt:t+8,complete:true});check(r.events[0].type==="reopened"&&r.events[0].notify,"reopen");
  let rejected=false;try{reconcile({findings:[f,f],scope:"scan",observedAt:t})}catch{rejected=true}check(rejected,"duplicates rejected");
  return "15 assertions passed";
}
if(process.argv.includes('--self-test'))console.log(selfTest());
