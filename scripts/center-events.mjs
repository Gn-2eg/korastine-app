// Normalize completed match events without inferring an unreported event or player.
const name=v=>typeof v==="string"&&v.trim()&&v.length<=120&&!/[<>]/.test(v)?v.trim():"";
const count=v=>Number.isInteger(v)&&v>=0&&v<=99;
const id=v=>/^\d{1,18}$/.test(String(v??""));
export function normalizeCenterEvents(page,league,fixture,comp){
 const g=page?.general,h=page?.header,teams=h?.teams,raw=page?.content?.matchFacts?.events?.events;
 const date=Date.parse(fixture?.status?.utcTime),score=/^(\d+)\s*-\s*(\d+)$/.exec(String(fixture?.status?.scoreStr??""));
 if(!id(fixture?.id)||!id(fixture.home?.id)||!id(fixture.away?.id)||String(fixture.home.id)===String(fixture.away.id)||!Number.isFinite(date)||fixture.status.finished!==true||h?.status?.finished!==true||h.status.cancelled||h.status.awarded||String(g?.matchId)!==String(fixture.id)||!(g.leagueId===league.id||g.parentLeagueId===league.id)||String(g.homeTeam?.id)!==String(fixture.home.id)||String(g.awayTeam?.id)!==String(fixture.away.id)||Date.parse(h.status.utcTime)!==date||!Array.isArray(teams)||teams.length!==2||String(teams[0].id)!==String(fixture.home.id)||String(teams[1].id)!==String(fixture.away.id)||!score||!count(teams[0].score)||!count(teams[1].score)||teams[0].score!==Number(score[1])||teams[1].score!==Number(score[2]))throw Error("Unverified completed match identity");
 const stats=normalizeCenterStats(page);
 if(!Array.isArray(raw)||!raw.length)return stats?centerRecord(fixture,comp,date,teams,stats,null):null;
 const hs=teams[0].score,as=teams[1].score,rows=[],seen=new Set();let home=0,away=0,validGoals=true,last=-1;
 for(const e of raw){
  if(!e||e.isPenaltyShootoutEvent===true)continue;
  if(!["Goal","Card","Substitution","Half"].includes(e.type))continue;
  const time=e.time,added=e.overloadTime??0;
  if(!Number.isInteger(time)||time<0||time>120||!Number.isInteger(added)||added<0||added>30){if(e.type==="Goal")validGoals=false;continue}
  // Source timeline must be chronological, including stoppage time within a period.
  if(time<last)throw Error("Out-of-order event timeline");last=time;
  const min=String(time)+(added?"+"+added:"")+"′",side=e.isHome===true?"home":e.isHome===false?"away":null;
  let k,label,sub="";
  if(e.type==="Half"){if(e.halfStrShort!=="HT")continue;k="ht";label="نهاية الشوط الأول";}
  else if(!side){if(e.type==="Goal")validGoals=false;continue}
  else if(e.type==="Goal"){
   k="goal";const player=name(e.player?.name??e.nameStr);
   if(!player){validGoals=false;continue}
   label="⚽ "+(e.ownGoal===true?"(عكسي) ":"")+player;
   if(side==="home")home++;else away++;
   if(!Array.isArray(e.newScore)||e.newScore[0]!==home||e.newScore[1]!==away)validGoals=false;
  }else if(e.type==="Card"){
   if(!["Yellow","Red","YellowRed"].includes(e.card))continue;
   const player=name(e.player?.name??e.nameStr);if(!player)continue;
   k="card";label=(e.card==="Yellow"?"🟨 ":"🟥 ")+player;
  }else{
   // The public page explicitly supplies a player swap; retain names without guessing direction.
   if(!Array.isArray(e.swap)||e.swap.length!==2)continue;
   const a=name(e.swap[0]?.name),b=name(e.swap[1]?.name);if(!a||!b||a===b)continue;
   k="sub";label="🔄 "+a+" / "+b;
  }
  const key=JSON.stringify([k,side,min,label]);if(seen.has(key))throw Error("Duplicate event");seen.add(key);
  rows.push({k,side,min,label,sub,h:home,a:away});
 }
 if(!rows.length||!validGoals||home!==hs||away!==as)return stats?centerRecord(fixture,comp,date,teams,stats,null):null;
 return centerRecord(fixture,comp,date,teams,stats,{rows,tally:true,hs,as});
}

function centerRecord(fixture,comp,date,teams,stats,events){
 return {version:1,competition:comp,id:String(fixture.id),date,home:name(fixture.home.name),away:name(fixture.away.name),homeId:String(fixture.home.id),awayId:String(fixture.away.id),hs:teams[0].score,as:teams[1].score,events,stats};
}
const statFields={total_shots:"totalShots",ShotsOnTarget:"shotsOnTarget",corners:"wonCorners",fouls:"foulsCommitted",yellow_cards:"yellowCards",red_cards:"redCards",Offsides:"offsides",keeper_saves:"saves",passes:"totalPasses",accurate_passes:"accuratePasses",interceptions:"interceptions","matchstats.headers.tackles":"totalTackles",BallPossesion:"possessionPct"};
export function normalizeCenterStats(page){
 const groups=page?.content?.stats?.Periods?.All?.stats;
 if(!Array.isArray(groups))return null;
 const values=new Map(),conflict=new Set();
 for(const g of groups)for(const s of Array.isArray(g.stats)?g.stats:[]){
  if(!Object.hasOwn(statFields,s?.key)||!Array.isArray(s.stats)||s.stats.length!==2)continue;
  const key=statFields[s.key];
  const v=s.stats.map(x=>key==="accuratePasses"&&typeof x==="string"&&/^\d+ \(\d{1,3}%\)$/.test(x)?Number(x.split(" ")[0]):x);
  if(!v.every(x=>Number.isInteger(x)&&x>=0&&x<=5000))continue;
  if(key==="possessionPct"&&(v.some(x=>x>100)||Math.abs(v[0]+v[1]-100)>1))continue;
  if(values.has(key)&&JSON.stringify(values.get(key))!==JSON.stringify(v))conflict.add(key);
  else values.set(key,v);
 }
 for(const k of conflict)values.delete(k);
 const bounded=(part,total)=>{if(values.has(part)&&values.has(total)&&values.get(part).some((x,i)=>x>values.get(total)[i]))values.delete(part)};
 bounded("shotsOnTarget","totalShots");bounded("accuratePasses","totalPasses");
 return values.size?Object.fromEntries(values):null;
}
