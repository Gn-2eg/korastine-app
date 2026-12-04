// Observations originate only from the trusted scheduled repository checkout.
export const international=new Set("uefa.champions eng.1 ksa.1 ksa.kings.cup esp.1 ita.1 ger.1 fra.1 tur.1 uefa.europa uefa.europa.conf caf.champions caf.confed afc.champions fifa.world fifa.worldq.caf fifa.worldq.uefa fifa.worldq.afc fifa.worldq.conmebol caf.nations uefa.euro conmebol.america afc.asian.cup uefa.nations fifa.friendly eng.fa eng.league_cup esp.copa_del_rey ita.coppa_italia usa.1".split(" "));
export const regional=new Set(["egy","egylc","egycup","egysuper","uae"]);
const id=v=>typeof v==="string"&&/^\d{1,20}$/.test(v)?v:typeof v==="number"&&Number.isSafeInteger(v)&&v>0?String(v):null;
const name=v=>typeof v==="string"&&v.trim().length>0&&v.length<=150?v.trim():null;
const score=v=>typeof v==="number"||typeof v==="string"&&/^\d+$/.test(v)?Number.isInteger(Number(v))&&Number(v)>=0&&Number(v)<=30?Number(v):null:null;
const DAY=86400000,ISO=v=>new Date(v).toISOString();
function canonical(row,now){
 const {fixture_key,competition,home_id,away_id,home_name,away_name,kickoff,observed_at,status,home_goals,away_goals}=row;
 const t=Date.parse(kickoff),at=Date.parse(observed_at),parts=String(fixture_key).split(":");
 if(parts.length!==3||!id(parts[2])||parts[1]!==competition||!(parts[0]==="international"?international.has(competition):parts[0]==="regional"&&regional.has(competition))||!id(home_id)||!id(away_id)||home_id===away_id||!name(home_name)||!name(away_name)||!Number.isFinite(t)||Math.abs(now-t)>35*DAY||!Number.isFinite(at)||at>now+120000||now-at>6*3600000||!["upcoming","live","final","closed"].includes(status))throw Error("invalid observation");
 if(status==="final"&&(score(home_goals)===null||score(away_goals)===null||typeof home_goals!=="number"||typeof away_goals!=="number"||at<t))throw Error("invalid final");
 if(status!=="final"&&(home_goals!==null||away_goals!==null))throw Error("unexpected score");
 return {fixture_key,competition,home_id,away_id,home_name,away_name,kickoff:ISO(t),observed_at:ISO(at),status,home_goals,away_goals};
}
export function validateBatch(rows,now=Date.now()){
 if(!Array.isArray(rows)||rows.length>1000)throw Error("batch limit");
 const seen=new Set();return rows.map(row=>{const x=canonical(row,now);if(seen.has(x.fixture_key))throw Error("duplicate fixture");seen.add(x.fixture_key);return x});
}
export function buildCatalog(boards,region,now=Date.now()){
 const entries=new Map(),conflicts=new Set(),skips={stale:0,invalid:0,retained:0,conflicting:0};
 function put(row){try{const x=canonical(row,now),old=entries.get(x.fixture_key);if(old){const different=["home_id","away_id","kickoff","status","home_goals","away_goals"].some(k=>old[k]!==x[k]);if(different&&old.observed_at===x.observed_at||old.home_id!==x.home_id||old.away_id!==x.away_id){conflicts.add(x.fixture_key);return}if(old.observed_at>=x.observed_at)return}entries.set(x.fixture_key,x)}catch{skips.invalid++}}
 function fresh(at){return Number.isFinite(at)&&at<=now+120000&&now-at<=6*3600000}
 for(const day of boards){
  if(!day||!/^\d{8}$/.test(day.day)||!day.boards)continue;
  for(const [comp,b] of Object.entries(day.boards)){
   if(!international.has(comp)||!Array.isArray(b.events))continue;
   if(!fresh(b.at)){skips.stale+=b.events.length;continue}
   for(const e of b.events){
    if(e.ksRetained===true){skips.retained++;continue}
    const at=Number(e.ksObservedAt||b.at),t=Date.parse(e.date),s=e.status?.type,teams=e.competitions?.[0]?.competitors||[],h=teams.filter(x=>x.homeAway==="home"),a=teams.filter(x=>x.homeAway==="away");
    if(!fresh(at)||at>b.at+2000){skips.stale++;continue}
    if(!id(e.id)||!Number.isFinite(t)||h.length!==1||a.length!==1||!["pre","in","post"].includes(s?.state)){skips.invalid++;continue}
    if(Math.abs(now-t)>35*DAY)continue;
    const closed=/CANCEL|POSTPON|ABANDON|FORFEIT|SUSPEND|UNVERIFIED/i.test(s.name||"");
    const final=s.state==="post"&&s.completed===true&&!closed;
    const status=closed?"closed":final?"final":s.state==="in"?"live":s.state==="pre"?"upcoming":"closed";
    put({fixture_key:"international:"+comp+":"+id(e.id),competition:comp,home_id:id(h[0].team?.id),away_id:id(a[0].team?.id),home_name:name(h[0].team?.displayName),away_name:name(a[0].team?.displayName),kickoff:ISO(t),observed_at:ISO(at),status,home_goals:final?score(h[0].score):null,away_goals:final?score(a[0].score):null});
   }
  }
 }
 for(const [comp,b] of Object.entries(region?.competitions||{})){
  if(!regional.has(comp)||!Array.isArray(b.matches))continue;
  if(!fresh(b.at)){skips.stale+=b.matches.length;continue}
  for(const m of b.matches){
   const t=m.date,k=id(m.fotmobId),at=Number(m.ksBoardAt||b.at);
   if(!Number.isFinite(t)||!k||m.comp!==comp||m.ksRetained||m.ksStale||!fresh(at)||at>b.at+2000){skips.invalid++;continue}
   if(Math.abs(now-t)>35*DAY)continue;
   const status=m.status==="ft"?"final":m.status==="upcoming"?"upcoming":m.status==="live"?"live":"closed";
   put({fixture_key:"regional:"+comp+":"+k,competition:comp,home_id:id(m.providerHomeId),away_id:id(m.providerAwayId),home_name:name(m.homeRaw||m.home),away_name:name(m.awayRaw||m.away),kickoff:ISO(t),observed_at:ISO(at),status,home_goals:status==="final"?score(m.hs):null,away_goals:status==="final"?score(m.as):null});
  }
 }
 for(const k of conflicts)entries.delete(k);skips.conflicting=conflicts.size;
 return {rows:[...entries.values()].sort((a,b)=>a.fixture_key.localeCompare(b.fixture_key)),skips};
}
