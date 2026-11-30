import assert from "node:assert/strict";
import {parseDirect,parseEspn} from "./enrich-h2h.mjs";
const now=Date.now(),old=now-86400000,anchor={id:"123",h:"10",a:"20",date:now,leagueId:71};
const direct={general:{matchId:"123",leagueId:71,homeTeam:{id:10},awayTeam:{id:20},matchTimeUTC:new Date(now).toISOString()},content:{h2h:{matches:[{matchUrl:"/matches/x#456",home:{id:20},away:{id:10},league:{id:151,name:"Cup"},status:{utcTime:new Date(old).toISOString(),finished:true,scoreStr:"2 - 0"}},{matchUrl:"/matches/x#457",home:{id:30},away:{id:10},league:{id:151},status:{utcTime:new Date(old).toISOString(),finished:true,scoreStr:"5 - 0"}}]}}};
assert.deepEqual(parseDirect(direct,anchor,now).matches,[["456",old,"20","10",2,0,"ext.151"]]);
assert.throws(()=>parseDirect(direct,{...anchor,h:"30"},now));
const m={eid:"1",homeId:"10",awayId:"20",date:now},competitors=[{homeAway:"home",team:{id:"10"},score:"0"},{homeAway:"away",team:{id:"20"},score:"1"}];
const espn={header:{id:"1",competitions:[{date:new Date(now).toISOString(),competitors}]},seasonseries:[{type:"head-to-head",events:[{id:"2",date:new Date(old).toISOString(),status:"post",statusType:{completed:true,state:"post",name:"STATUS_FULL_TIME"},competitors,competitionName:"Second division",links:[{href:"sportscenter://x?sportName=soccer&leagueAbbrev=eng.2&gameId=2"}]}]}]};
assert.deepEqual(parseEspn(espn,m,now).matches,[["2",old,"10","20",0,1,"eng.2"]]);assert.throws(()=>parseEspn(espn,{...m,awayId:"21"},now));assert.throws(()=>parseEspn({...espn,seasonseries:[]},m,now));console.log("H2H ENRICHMENT QA PASS");
