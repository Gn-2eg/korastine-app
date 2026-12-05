import assert from "node:assert/strict";
import fs from "node:fs";
import {selectPublicCards,complementRegional} from "./refresh-complementary.mjs";
import {retainVerifiedMetadata,sameFixtureIdentity} from "./complementary-enrichment.mjs";
const date=Date.parse("2026-12-02T15:00:00Z");
const base={comp:"egylc",source:"fotmob",sourceId:"fotmob:6019579",fotmobId:"6019579",providerHomeId:"608449",providerAwayId:"101752",home:"Ceramica Cleopatra",away:"Ghazl El Mehalla",date,status:"upcoming",hs:null,as:null};
const html='<li id="m_123" title="مباراة سيراميكا كليوباترا و غزل المحلة فى كأس الرابطة المصرية"><a href="/matches/details/235418">match</a></li>';
assert.deepEqual(selectPublicCards(html,[base],date),[{path:"/matches/details/235418",id:"235418"}]);
assert.equal(selectPublicCards(html,[base,base],date).length,0);
assert.equal(selectPublicCards(html,[base],date+72*3600000).length,0);
const detail='<title>معلومات مباراة سيراميكا كليوباترا و غزل المحلة فى كأس الرابطة المصرية الأربعاء , 2 ديسمبر 2026 - بطولات</title><li><img src="/assets/images/stopwatch.png"><span>05:00 م</span></li><li><img src="/assets/images/field.png"><span>ستاد برج العرب</span></li><li><img src="/assets/images/referee.png"><span>هيثم عثمان</span></li><li><img src="/assets/images/television.png"><span>أون سبورت ماكس</span><span>محمد الكواليني</span></li>';
const comp={egylc:{at:date,matches:[base]}};
const calls=[];
const result=await complementRegional(comp,{now:date,pause:0,fetcher:async url=>{calls.push(url);return {ok:true,text:async()=>url.endsWith("/match-score")?html:detail}}});
assert.equal(calls.length,2);assert.equal(result.filled.length,4);assert.equal(result.competitions.egylc.matches.length,1);
const row=result.competitions.egylc.matches[0];assert.equal(row.channel,"أون سبورت ماكس");assert.equal(row.sourceId,base.sourceId);assert.equal(row.status,base.status);
assert.equal(retainVerifiedMetadata([base],[row])[0].channel,row.channel);
assert.equal(retainVerifiedMetadata([{...base,date:date+86400000}],[row])[0].channel,undefined);
let denied=0;const no=await complementRegional(comp,{now:date,pause:0,fetcher:async()=>{denied++;return{ok:false,status:403}}});
assert.equal(denied,1);assert.equal(no.filled.length,0);assert.deepEqual(no.competitions,comp);
const code=fs.readFileSync("live.js","utf8");
const L=new Function("window","localStorage",code+";return window.KS_LIVE")({}, {getItem:()=>null,setItem:()=>{}});
const primary={comp:"egylc",source:"curva",sourceId:"c1",home:base.home,away:base.away,date,status:"ft",hs:2,as:0};
const merged=L.mergeRegionalForQA([primary],{at:date,matches:[row]},"egylc");
assert.equal(merged.length,1);assert.equal(merged[0].sourceId,"c1");assert.equal(merged[0].status,"ft");assert.equal(merged[0].channel,row.channel);assert.equal(primary.channel,undefined);
const conflicting=L.mergeRegionalForQA([primary],{at:date,matches:[{...row,status:"ft",hs:1,as:0}]},"egylc");
assert.equal(conflicting[0].channel,undefined);
const other=L.mergeRegionalForQA([primary],{at:date,matches:[{...row,date:date+3600000}]},"egylc");
assert.equal(other[0].channel,undefined);
console.log("METADATA_PIPELINE_PASS discovery, enrichment, refusal, identity, score preservation, metadata transfer");

const aliases=[["Al Ittihad","الاتحاد السكندري"],["El Geish","طلائع الجيش"],["Al Ahly","الأهلي"],["National Bank of Egypt","البنك الأهلي"],["Abu Qair Semad","أبو قير للأسمدة"],["Enppi","إنبي"],["Masr","زد"],["AL Masry","المصري"],["Olympic El Qanah FC","القناة"],["Asyut Petrol","بترول أسيوط"],["Kahrbaa Ismailia","كهرباء الإسماعيلية"]];
for(const comp of ["egy","egylc","egycup","egysuper"])for(const [en,ar] of aliases){
 const a={comp,home:en,away:"Ceramica Cleopatra",date},b={comp,home:ar,away:"سيراميكا كليوباترا",date};
 assert.ok(sameFixtureIdentity(a,b),comp+":"+en);
 assert.equal(sameFixtureIdentity(a,{...b,date:date+60000}),false);
 assert.equal(sameFixtureIdentity(a,{...b,home:b.away,away:b.home}),false);
}
assert.equal(sameFixtureIdentity({comp:"egy",home:"Al Ahly",away:"National Bank of Egypt",date},{comp:"egy",home:"البنك الأهلي",away:"الأهلي",date}),false);
assert.equal(sameFixtureIdentity({comp:"ksa.1",home:"Al Ittihad",away:"Ceramica Cleopatra",date},{comp:"ksa.1",home:"الاتحاد السكندري",away:"Ceramica Cleopatra",date}),false);
assert.equal(sameFixtureIdentity({comp:"egy",home:"Masr",away:"AL Masry",date},{comp:"egy",home:"المصري",away:"زد",date}),false);
console.log("EGYPT_ALIAS_SCOPE_PASS",JSON.stringify({competitions:4,aliasPairs:aliases.length,distinctTeamsPreserved:true}));

const app=fs.readFileSync("app.js","utf8"),ja=app.indexOf("function j(e){"),jb=app.indexOf("function P(",ja),ta=app.indexOf("function KSVerifiedTVMatch("),tb=app.indexOf("function KSTvLoad(",ta);
assert.ok(ja>=0&&jb>ja&&ta>=0&&tb>ta,"TV selector available");
const metadata=new Function(app.slice(ja,jb)+app.slice(ta,tb)+";return KSCardMetadata")();
const names=(comp,name)=>L.teamIn(comp,name);
const tv={home:"سيراميكا كليوباترا",away:"غزل المحلة",kick:date,fetchedAt:date-60000,ch:"ON Sport",cm:"Commentator"};
const fixture={...base,homeRaw:"Ceramica Cleopatra",awayRaw:"Ghazl El Mehalla",home:"سيراميكا كليوباترا",away:"غزل المحلة"};
assert.equal(metadata(fixture,[tv],date,names).channel,"ON Sport");
assert.equal(metadata({...fixture,channel:"Verified channel"},[tv],date,names).channel,"Verified channel");
assert.equal(metadata(fixture,[{...tv,home:tv.away,away:tv.home}],date,names).channel,null);
assert.equal(metadata(fixture,[{...tv,kick:date+60000}],date,names).channel,null);
assert.equal(metadata(fixture,[{...tv,fetchedAt:date-25*3600000}],date,names).channel,null);
assert.equal(metadata(fixture,[tv,{...tv,ch:"Other"}],date,names).channel,null);
assert.equal(metadata({...fixture,status:"ft"},[tv],date+86400000,names).channel,"ON Sport");
assert.equal(metadata(fixture,[{...tv,fetchedAt:date+180000}],date,names).channel,null);
console.log("CARD_TV_IDENTITY_PASS",JSON.stringify({exactKickoff:true,orderedTeams:true,verifiedFieldsPreserved:true,staleRejected:true,duplicatesRejected:true}));


const actualTv=JSON.parse(fs.readFileSync("tv.json","utf8"));
const dayBoard=JSON.parse(fs.readFileSync("scoreboards/20261204.json","utf8"));
const cases=[["tur.1","401888231","الدوري التركي"],["ger.1","401884718","الدوري الألماني"],["esp.1","401882786","الدوري الإسباني"],["ksa.1","401900869","الدوري السعودي للمحترفين"]];
for(const [comp,id,lg] of cases){
 const event=dayBoard.boards[comp].events.find(e=>String(e.id)===id);
 assert.ok(event,comp);
 const h=event.competitions[0].competitors.find(c=>c.homeAway==="home").team.displayName;
 const a=event.competitions[0].competitors.find(c=>c.homeAway==="away").team.displayName;
 const date=Date.parse(event.date);
 const match={comp,home:h,away:a,date,status:"ft"};
 const records=actualTv.matches.filter(x=>x.lg===lg&&x.kick===date);
 const matched=metadata(match,records,date+3600000,names);
 // Existing snapshots may rotate, so deterministic aliases are verified separately.
 console.log("TV_REAL_MATCH_SAMPLE",JSON.stringify({comp,id,records:records.length,channel:!!matched.channel,commentator:!!matched.commentator}));
}
const tur={comp:"tur.1",home:"Galatasaray",away:"Caykur Rizespor",date,status:"ft"};
const turTv={home:"جالاتاسراي",away:"تشايكور ريزه سبور",kick:date,fetchedAt:date,ch:"Verified TV",cm:"Verified commentator",venue:"Verified stadium"};
assert.equal(metadata(tur,[turTv],date,names).channel,"Verified TV");
assert.equal(metadata(tur,[turTv],date,names).venue,"Verified stadium");
assert.equal(metadata({...tur,venue:"Existing venue"},[turTv],date,names).venue,"Existing venue");
assert.equal(metadata({...tur,comp:"eng.1"},[turTv],date,names).channel,null);
assert.equal(metadata(tur,[{...turTv,kick:date+60000}],date,names).channel,null);
assert.equal(metadata(tur,[{...turTv,home:turTv.away,away:turTv.home}],date,names).channel,null);
assert.equal(metadata(tur,[turTv,{...turTv,ch:"Conflicting channel"}],date,names).channel,null);
assert.ok(app.includes('"tur.1":["الدوري التركي"'));
console.log("SCOPED_TV_ALIAS_AND_VENUE_PASS");
