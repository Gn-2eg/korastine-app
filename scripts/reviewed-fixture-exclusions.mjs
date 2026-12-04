// Evidence-based quarantine for incorrectly categorized retained observations.
// Do not infer cancellation or remove a live/finished or newly observed fixture.
export const reviewedExclusions=[Object.freeze({
 competition:"fifa.friendly",id:"401930339",kickoff:"2026-12-05T17:30:00Z",homeId:"448",awayId:"457",
 reason:"Incorrect men's fixture classification; official England schedule lists no men's game and confirms women's World Cup qualifying match at the exact time.",
 evidence:["https://www.englandfootball.com/england/mens-senior-team/fixtures-results","https://www.englandfootball.com/england/womens-senior-team/fixtures-results/2026-27/world-cup-qualifiers/england-v-ukraine-world-cup-qualifying-play-off-saturday-5-december-2026-match-centre","https://www.wembleystadium.com/events/2026/England-Women-v-Ukraine---Away-Supporters"],
 reviewedOn:"2026-12-04"
})];
export function partitionReviewedRetained(comp,events){
 const kept=[],excluded=[];
 for(const event of events){
  const c=event.competitions?.[0]?.competitors||[],id=side=>String(c.find(t=>t.homeAway===side)?.team?.id||"");
  const hit=reviewedExclusions.find(r=>comp===r.competition&&String(event.id)===r.id&&Date.parse(event.date)===Date.parse(r.kickoff)&&id("home")===r.homeId&&id("away")===r.awayId&&event.ksRetained===true&&event.status?.type?.state==="pre"&&event.status?.type?.name==="STATUS_SCHEDULED");
  if(hit)excluded.push({id:hit.id,competition:comp,reason:hit.reason,evidence:hit.evidence,observedAt:event.ksObservedAt||null});else kept.push(event);
 }
 return {events:kept,excluded};
}
