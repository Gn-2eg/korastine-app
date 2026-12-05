// A rejected/omitted fixture must not freeze all other results in a league-day.
import {assertSafeReplacement} from "./fixture-safety.mjs";
const id=e=>String(e?.id??"");
const state=e=>e?.status?.type?.state;
const reschedulable=e=>/POSTPON|SUSPEND/i.test(e?.status?.type?.name||"");
const terminal=e=>!reschedulable(e)&&(state(e)==="post"||/CANCEL|ABANDON|FORFEIT/i.test(e?.status?.type?.name||""));
const safetyStatus=e=>terminal(e)?"terminal":reschedulable(e)?"interrupted":state(e);
const teams=e=>{const c=e?.competitions?.[0]?.competitors;if(!Array.isArray(c)||c.length!==2)return null;const ids=["home","away"].map(side=>String(c.find(t=>t.homeAway===side)?.team?.id??""));return ids.every(i=>/^\d+$/.test(i))&&ids[0]!==ids[1]?ids.join("|"):null};
export function mergeBoardObservations(previous,incoming,at){
 if(!Number.isFinite(at)||at<=0||!Array.isArray(incoming))throw Error("invalid observation");
 assertSafeReplacement([],incoming,{id,status:state});
 const prior=Array.isArray(previous?.events)?previous.events:[],old=new Map(prior.map(e=>[id(e),e])),out=[],retained=[];
 for(const next of incoming){
   const k=id(next),before=old.get(k);old.delete(k);
   if(!Number.isFinite(Date.parse(next.date))||!teams(next)||!["pre","in","post"].includes(state(next))){if(!before)throw Error("invalid new fixture "+k);out.push({...before,ksObservedAt:before.ksObservedAt||previous.at,ksRetained:true});retained.push({id:k,reason:"invalid observation"});continue}
   if(before&&(teams(before)&&teams(before)!==teams(next)||terminal(before)&&!terminal(next))){
     out.push({...before,ksObservedAt:before.ksObservedAt||previous.at,ksRetained:true});retained.push({id:k,reason:"identity or terminal regression"});continue;
   }
   out.push({...next,ksObservedAt:at});
 }
 for(const [k,e] of old){out.push({...e,ksObservedAt:e.ksObservedAt||previous.at,ksRetained:true});retained.push({id:k,reason:"unexplained omission"});}
 assertSafeReplacement(prior,out,{id,status:safetyStatus,terminal:v=>v==="terminal",active:v=>v!=="terminal"});
 return {events:out.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)||id(a).localeCompare(id(b))),retained};
}
