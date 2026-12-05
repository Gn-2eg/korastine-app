import fs from "node:fs/promises";
import assert from "node:assert/strict";
import {parseWinwinState} from "./winwin-enrichment.mjs";
import {publicMatchSummary,describeSection} from "./winwin-public-details.mjs";
const origin="https://www.winwin.com",path="/كرة-قدم/مباراة/نيوم-ضد-الخلود-2026-12-04";
const comp="ksa.1",canonicalId="401900863",providerId="3297989";
const id=v=>/^\d{1,18}$/.test(String(v??""));
const text=v=>typeof v==="string"&&v.trim()&&v.length<=160&&!/[<>\u0000-\u001f]/.test(v)?v.trim():null;
const number=v=>typeof v==="number"&&Number.isFinite(v)?v:null;
const raw=JSON.parse(await fs.readFile("scoreboards/20261204.json","utf8"));
const board=raw.boards[comp].events.find(e=>String(e.id)===canonicalId);
assert.ok(board);
const competitors=board.competitions[0].competitors,home=competitors.find(x=>x.homeAway==="home"),away=competitors.find(x=>x.homeAway==="away");
assert.equal(String(home.team.id),"130899");assert.equal(String(away.team.id),"22028");assert.equal(board.status.type.state,"post");assert.equal(board.status.type.completed,true);
const response=await fetch(origin+path,{redirect:"error",signal:AbortSignal.timeout(15000)});
assert.equal(response.status,200,"Public source unavailable; no data written");
const html=await response.text();assert.ok(Buffer.byteLength(html)<4000000);
const state=parseWinwinState(html),match=state["api-https---www-winwin-com-api-matches-"+providerId+"-v-01"];
assert.ok(match&&String(match.id)===providerId&&new URL(match.link,origin).pathname===new URL(path,origin).pathname);
assert.equal(match.league.id,2980,"Reviewed Saudi league mapping");
assert.equal(match.team1.name,"نيوم");assert.equal(match.team2.name,"الخلود");
assert.equal(match.status,"ended");
assert.ok(id(match.team1.id)&&id(match.team2.id)&&match.team1.id!==match.team2.id);
assert.equal(new Date(board.date).toISOString().slice(0,16),match.date.slice(0,10)+"T"+match.kickoffTime);
assert.equal(Number(home.score),match.team1Score);assert.equal(Number(away.score),match.team2Score);
const summary=publicMatchSummary(state,providerId);assert.ok(summary);
const sections=summary.sections,stats=sections.matchExtraDetails?.playerStats;
assert.ok(Array.isArray(stats)&&stats.length<=60);
const byId=new Map();
for(const p of stats){assert.ok(id(p.player_id)&&id(p.team_id));assert.ok(!byId.has(String(p.player_id)));byId.set(String(p.player_id),p)}
const example=stats.find(p=>p.name==="ناثان زيزي")??stats[0];
console.log("WINWIN_PILOT_SCHEMA",JSON.stringify({leagueId:match.league.id,rating:sections.matchLineups.team1Lineup.formation.goalkeeper.winwinRating,playerStatShape:describeSection(example.stats),playerStatsExample:example.stats,playerRole:example.position,referees:sections.referees.map(r=>({name:r.name,title:r.title})),channelCommentators:sections.broadcastingChannels.map(c=>describeSection(c.commentatorsList))}));
function individualStats(player){
 const groups=Array.isArray(player.stats)?player.stats:[];
 assert.ok(groups.length<=16);
 const result=[];
 for(const g of groups){
  const title=text(g.title);if(!title||!Array.isArray(g.items))continue;
  const rows=[];
  for(const item of g.items.slice(0,60)){
   const label=text(item.title),value=text(typeof item.value==="number"?String(item.value):item.value);
   if(label&&value&&/^-?\d+(?:[.,]\d+)?(?:%|\/\d+(?:\s*\(\d+(?:\.\d+)?%\))?)?$/.test(value))rows.push({label,value});
  }
  if(rows.length)result.push({title,rows});
 }
 return result;
}
const sides=[];
for(const [i,side] of ["home","away"].entries()){
 const team=i===0?match.team1:match.team2,sideLineup=sections.matchLineups[i===0?"team1Lineup":"team2Lineup"];
 const formation=sideLineup.formation;
 const rows=[["GK",[formation.goalkeeper]],["DF",formation.defenders],["MF",formation.midfielders],["FW",formation.forwards],["SUB",sideLineup.substitutes]];
 const players=[];
 for(const [position,items] of rows){
  assert.ok(Array.isArray(items));
  for(const p of items){
   assert.ok(id(p.playerId));const player=byId.get(String(p.playerId));assert.ok(player&&String(player.team_id)===String(team.id),"Player/team identity mismatch");
   const name=text(p.playerName);assert.ok(name&&text(player.name)===name);
   const rating=number(p.winwinRating);
   const age=number(player.age);
   players.push({id:String(p.playerId),name,number:text(String(p.playerNumber??"")),position,starter:position!=="SUB",rating:rating!==null&&rating>0&&rating<=10?rating:null,age:age!==null&&age>=15&&age<=70?age:null,nationality:text(player.nationality),role:text(player.position),stats:individualStats(player)});
  }
 }
 assert.equal(players.filter(p=>p.starter).length,11);
 assert.equal(new Set(players.map(p=>p.id)).size,players.length);
 sides.push({side,teamId:String(i===0?home.team.id:away.team.id),formation:[formation.defenders.length,formation.midfielders.length,formation.forwards.length].join("-"),players});
}
const report={version:1,competition:comp,eventId:canonicalId,date:Date.parse(board.date),hs:Number(home.score),as:Number(away.score),home:sides[0],away:sides[1],observedAt:Date.now(),metadata:{venue:text(match.stadium),referee:text(sections.referees?.find(x=>x.title==="الحكم الرئيسي")?.name),channels:(match.matchChannels??[]).map(x=>text(x.name)).filter(Boolean).slice(0,40)},teamStats:(sections.matchStatItems??[]).flatMap(x=>{const label=text(x.title),h=text(String(x.team1Stat??"")),a=text(String(x.team2Stat??""));return label&&h&&a&&/^[\d.,]+%?$/.test(h)&&/^[\d.,]+%?$/.test(a)?[{label,home:h,away:a,percent:x.isPercentage===true}]:[]})};
assert.ok(sides.every(s=>s.players.some(p=>p.rating!==null)),"Numeric ratings unavailable");
await fs.mkdir("provider-data/match-details",{recursive:true});
await fs.writeFile("provider-data/match-details/"+canonicalId+".json",JSON.stringify(report)+"\n");
console.log("WINWIN_PILOT_PASS",JSON.stringify({fixture:canonicalId,players:sides.reduce((n,s)=>n+s.players.length,0),ratings:sides.flatMap(s=>s.players).filter(p=>p.rating!==null).length,playersWithStats:sides.flatMap(s=>s.players).filter(p=>p.stats.length).length,teamStats:report.teamStats.length,referee:!!report.metadata.referee}));
