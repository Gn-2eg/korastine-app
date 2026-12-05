import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {regionalVenue,enrichRegionalVenues} from "./venue-enrichment.mjs";
import {createPublicReader} from "./public-page-reader.mjs";
const now=Date.parse("2026-12-06T08:00:00Z"),date=Date.parse("2026-12-05T15:00Z");
const row={comp:"egy",fotmobId:"123",providerHomeId:"11",providerAwayId:"22",date,status:"ft",hs:1,as:0};
const raw={id:123,home:{id:11},away:{id:22},pageUrl:"/matches/test/123",status:{utcTime:new Date(date).toISOString(),finished:true,scoreStr:"1 - 0"}};
const page={general:{matchId:123,homeTeam:{id:11},awayTeam:{id:22}},header:{status:raw.status},content:{matchFacts:{infoBox:{Stadium:{name:"QA Stadium"}}}}};
assert.equal(regionalVenue(row,raw,page,now).name,"QA Stadium");
for(const change of [{date:date+60000},{providerHomeId:"99"},{hs:2},{status:"cancelled"}])assert.equal(regionalVenue({...row,...change},raw,page,now),null);
assert.equal(regionalVenue(row,raw,{...page,content:{matchFacts:{infoBox:{Stadium:{name:"TBD"}}}}},now),null);
const comps={egy:{season:"2026/2027",at:now,matches:[row]}};
const league={details:{selectedSeason:"2026/2027"},fixtures:{allMatches:[raw]}};
const reader={league:async()=>league,match:async()=>page,refused:false};
const test=await enrichRegionalVenues(comps,reader,{now,limit:1});
assert.equal(test.filled,1);assert.equal(test.competitions.egy.matches[0].venue,"QA Stadium");
assert.deepEqual(comps.egy.matches[0],row);
const {venue,venueEvidence,...rest}=test.competitions.egy.matches[0];assert.deepEqual(rest,row);
console.log("REGIONAL_VENUE_UNIT_PASS");
if(process.argv.includes("--actual")){
 const payload=JSON.parse(await fs.readFile("egypt-fixtures.json","utf8"));
 const result=await enrichRegionalVenues(payload.competitions,createPublicReader(),{limit:16});
 for(const [comp,b] of Object.entries(result.competitions)){
  const prior=payload.competitions[comp];assert.equal(b.at,prior.at);assert.equal(b.matches.length,prior.matches.length);
  for(let i=0;i<b.matches.length;i++){const a=prior.matches[i],n=b.matches[i];if(a.venue===n.venue){assert.deepEqual(a,n);continue}assert.ok(!a.venue);const copy={...n};delete copy.venue;delete copy.venueEvidence;if(Object.hasOwn(a,"venue"))copy.venue=a.venue;assert.deepEqual(copy,a)}
 }
 await fs.writeFile("egypt-fixtures.json",JSON.stringify({...payload,competitions:result.competitions})+"\n");
 console.log("REGIONAL_VENUE_ACTUAL",JSON.stringify({checked:result.checked,filled:result.filled,refused:result.refused,results:result.results}));
}
