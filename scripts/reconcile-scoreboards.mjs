// Reconcile duplicate provider IDs across daily snapshots, without altering observation timestamps.
import fs from "node:fs/promises";
import path from "node:path";
const state=e=>e.status?.type?.state;
const postponed=e=>/POSTPON/i.test(e.status?.type?.name||"");
const scheduled=e=>state(e)==="pre"&&!/POSTPON|CANCEL|ABANDON|FORFEIT|SUSPEND|UNVERIFIED/i.test(e.status?.type?.name||"")&&!placeholder(e);
const placeholder=e=>/\b(?:TBD|TBA|TBC)\b|if necessary/i.test([e.status?.type?.detail,e.status?.type?.shortDetail].join(" "))||e.ifNecessary===true||e.competitions?.[0]?.ifNecessary===true;
function identity(e){
 const teams=e.competitions?.[0]?.competitors;
 if(!Array.isArray(teams)||teams.length!==2)return null;
 const ids=["home","away"].map(side=>{const t=teams.find(x=>x.homeAway===side)?.team;return t&&/^\d+$/.test(String(t.id))&&!/\b(?:TBD|TBA|TBC)\b/i.test(t.displayName||"")?String(t.id):null});
 return ids.every(Boolean)&&ids[0]!==ids[1]?ids.join("|"):null;
}
export function reconcileSnapshots(snapshots,now=Date.now()){
 const index=new Map(),dirty=new Set(),removed=[],unresolved=[];
 for(const snap of snapshots){
  for(const [comp,board] of Object.entries(snap.data.boards??{})){
   if(!Number.isFinite(board?.at)||board.at>now+120000||!Array.isArray(board.events))continue;
   for(const event of board.events){
    if(!/^\d+$/.test(String(event.id??""))||!Number.isFinite(Date.parse(event.date)))continue;
    const key=comp+"|"+event.id, group=index.get(key)||[];
    group.push({snap,comp,board,event});index.set(key,group);
   }
  }
 }
 for(const [key,rows] of index){
  if(rows.length<2)continue;
  const id=identity(rows[0].event);
  // A provider-confirmed new date can supersede an old explicitly postponed listing.
  // Require ordered team identity, distinct dates and a strictly newer, non-retained observation.
  if(id&&rows.length===2&&rows.every(x=>identity(x.event)===id)){
   const old=rows.find(x=>postponed(x.event)),next=rows.find(x=>scheduled(x.event)&&x.event.ksRetained!==true&&Date.parse(x.event.date)>=now);
   const observed=x=>x.event.ksObservedAt||x.board.at;
   if(old&&next&&old!==next&&old.event.date!==next.event.date&&observed(next)>observed(old)&&observed(next)<=now+120000){
    old.board.events=old.board.events.filter(e=>e!==old.event);dirty.add(old.snap);
    removed.push({key,from:old.snap.data.day,to:next.snap.data.day,date:next.event.date,provisional:true,reason:"confirmed reschedule"});continue;
   }
  }
  // Never treat an explicit cancellation or interruption as a normal future duplicate.
  if(rows.some(x=>/POSTPON|CANCEL|ABANDON|FORFEIT|SUSPEND|UNVERIFIED/i.test(x.event.status?.type?.name||""))){unresolved.push({key,reason:"explicit status conflict"});continue;}
  // Do not remove played/live matches, unknown teams, conflicting identities, or past fixtures.
  if(!id||rows.some(x=>identity(x.event)!==id||state(x.event)!=="pre"||Date.parse(x.event.date)<now)){unresolved.push({key,reason:"identity/status/date conflict"});continue}
  const ranked=rows.slice().sort((a,b)=>Number(placeholder(a.event))-Number(placeholder(b.event))||(b.event.ksObservedAt||b.board.at)-(a.event.ksObservedAt||a.board.at));
  const best=ranked[0],second=ranked[1];
  if(placeholder(best.event)||(!placeholder(second.event)&&(best.event.ksObservedAt||best.board.at)===(second.event.ksObservedAt||second.board.at))){unresolved.push({key,reason:"no decisive observation"});continue}
  for(const x of ranked.slice(1)){
   // An explicitly scheduled observation outranks an old placeholder; otherwise require newer data.
   if(!placeholder(x.event)&&(best.event.ksObservedAt||best.board.at)<=(x.event.ksObservedAt||x.board.at)){unresolved.push({key,reason:"non-older competing observation"});continue}
   x.board.events=x.board.events.filter(e=>e!==x.event);
   dirty.add(x.snap);
   removed.push({key,from:x.snap.data.day,to:best.snap.data.day,date:best.event.date,provisional:true});
  }
 }
 return {dirty:[...dirty],removed,unresolved};
}
export async function reconcileScoreboards(dir="scoreboards",now=Date.now()){
 const snapshots=[];
 for(const name of (await fs.readdir(dir)).filter(x=>/^\d{8}\.json$/.test(x))){
  const file=path.join(dir,name);
  const data=JSON.parse(await fs.readFile(file,"utf8"));
  if(data.day!==name.slice(0,8)||!data.boards)throw Error("Invalid scoreboard "+name);
  snapshots.push({file,data});
 }
 const result=reconcileSnapshots(snapshots,now);
 for(const snap of result.dirty){
  const tmp=snap.file+".reconcile.tmp";
  await fs.writeFile(tmp,JSON.stringify(snap.data)+"\n");
  await fs.rename(tmp,snap.file);
 }
 return {files:result.dirty.length,removed:result.removed,unresolved:result.unresolved};
}
