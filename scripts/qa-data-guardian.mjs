import assert from "node:assert/strict";import {compareCounts,addCount,pendingOpponent,pendingName} from "./data-guardian.mjs";const expected=new Map(),observed=new Map();addCount(expected,"2026-12-01 egylc");addCount(expected,"2026-12-01 egylc");addCount(observed,"2026-12-01 egylc");assert.deepEqual(compareCounts(expected,observed),[{key:"2026-12-01 egylc",expected:2,actual:1}]);addCount(observed,"2026-12-01 egylc");assert.deepEqual(compareCounts(expected,observed),[]);assert.deepEqual(compareCounts(new Map(),new Map()),[]);console.log("GUARDIAN COUNT QA PASS");
assert.equal(pendingOpponent({home:{name:"Charlotte FC"},away:{name:"FC Cincinnati"}}),false);assert.equal(pendingOpponent({home:{name:"Dallas"},away:{name:"St. Louis City/Los Angeles FC"}}),true);

import {auditIdentity} from "./fixture-identity.mjs";
const match={comp:"eng.1",day:"2026-12-01",home:"Arsenal",away:"Chelsea",date:1796144400000,status:"ft",hs:2,as:1};
const check=(a,b)=>auditIdentity(a,b);
assert.equal(check([match],[match]).matched,1);
assert.equal(check([match],[{...match,away:"Everton"}]).findings[0].kind,"unmatched-or-alias");
assert.equal(check([match],[{...match,comp:"eng.fa"}]).matched,0);
assert.equal(check([match],[{...match,date:match.date+3600000}]).findings[0].kind,"kickoff-differs");
assert.equal(check([match],[match,{...match}]).findings[0].kind,"ambiguous-match");
assert.equal(check([match,{...match}],[match]).findings[0].kind,"reused-match");
assert.equal(check([match],[{...match,hs:0}]).findings[0].kind,"final-score-differs");
assert.equal(check([match],[{...match,status:"upcoming"}]).findings[0].kind,"finished-vs-upcoming");
assert.equal(auditIdentity([match],[{...match,home:"ARS",homeRaw:"Arsenal"}]).matched,1);
console.log("GUARDIAN IDENTITY QA PASS");

const milan={...match,comp:"ita.1",home:"Cagliari",away:"Milan"};assert.equal(check([milan],[{...milan,away:"AC Milan"}]).matched,1);assert.equal(check([{...milan,comp:"caf.confed"}],[{...milan,comp:"caf.confed",away:"AC Milan"}]).matched,0);assert.equal(check([{...milan,away:"Inter"}],[{...milan,away:"AC Milan"}]).matched,0);const pending={...match,comp:"caf.confed",away:"TBC"};assert.equal(check([pending],[{...pending,away:"TBD Away"}]).findings[0].kind,"unresolved-opponent");console.log("SCOPED IDENTITY REGISTRY QA PASS");

const mls={comp:"usa.1",day:"2026-12-03",home:"St. Louis City",away:"Los Angeles FC",date:Date.parse("2026-12-03T01:30:00Z"),status:"upcoming"};const official={...mls,home:"St. Louis CITY SC",away:"LAFC",date:Date.parse("2026-12-03T01:00:00Z")};assert.equal(check([mls],[official]).officiallyResolved.length,1);assert.equal(check([mls],[{...official,date:official.date-60000}]).matched,0);assert.equal(check([mls],[official,official]).matched,0);console.log("OFFICIAL KICKOFF EVIDENCE QA PASS");

for(const n of ["TBC","TBD Away","Opponents TBC","Winner of CR Belouizdad / AS Douanes","To be confirmed"])assert.equal(pendingName(n),true,n);
for(const n of ["AS Douanes","CR Belouizdad","Singida Black Stars"]) {assert.equal(pendingName(n),false,n)}
const confirmed=new Map([["2026-12-04 caf.confed",1]]);const knownOnly=new Map();assert.equal(compareCounts(confirmed,knownOnly).length,1);assert.equal(pendingOpponent({home:{name:"Singida Black Stars"},away:{name:"TBC"}}),true);for(const n of ["Winner QF 1","Winner QF 2","Winner QF 3","Winner QF 4","Loser SF 2","Winner R16 3","Winner Quarter-final 1","Winner Match #12"])assert.equal(pendingName(n),true,n);
for(const n of ["Winners FC","Winner FC","Loser United","Queens Park Rangers","QF 1 FC"])assert.equal(pendingName(n),false,n);
const pendingSemi={home:{id:1001,name:"Winner QF 1"},away:{id:1002,name:"Winner QF 2"}};
assert.equal(pendingOpponent(pendingSemi),true);
assert.equal(pendingOpponent({home:{id:101,name:"Portland Timbers"},away:{id:102,name:"FC Dallas"}}),false);
console.log("PENDING OPPONENT QA PASS");

for(const [home,alias] of [["Rizespor","Caykur Rizespor"],["Amed Sportif","Amed SFK"],["Başakşehir","Istanbul Basaksehir"],["Erzurumspor FK","Erzurum BB"],["Kasımpaşa","Kasimpasa"]]){const a={...match,comp:"tur.1",home,away:"Alanyaspor"};assert.equal(check([a],[{...a,home:alias}]).matched,1);assert.equal(check([a],[{...a,home:alias,away:"Fenerbahce"}]).matched,0);assert.equal(check([a],[{...a,home:alias,date:a.date+3600000}]).matched,0)}
console.log("TURKISH TEAM IDENTITY QA PASS");
