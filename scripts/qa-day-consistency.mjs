import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const source=readFileSync(new URL("../live.js",import.meta.url),"utf8");
// canonicalDay calls KSRegionalFast, which live.js declares above KSLogoIndex, so take the real function.
const regionalStart=source.indexOf("function KSRegionalFast"),regionalFn=source.slice(regionalStart,source.indexOf("\n",regionalStart));
assert.ok(regionalStart>=0&&/KSRegionalFast\(m\)\{/.test(regionalFn),"KSRegionalFast must exist in live.js");
const extract=regionalFn+"\n"+source.slice(source.indexOf("var KSLogoIndex="),source.indexOf("function emitDay("));
const test=new Function("assert",`var t={"caf.champions":"league.png"},i={},n=false,A="unknown.png",d=x=>x,KLI=(m,s)=>s==="home"?"official.png":null,_=()=>null,KSConditional=m=>m,KSOfficialMLS=m=>m,KSProxyPick=(m,list)=>list&&list[0],KSProxyMerge=(m,p)=>{if(p){m.hs=p.hs;m.status=p.status}return m},KSProxyTime=v=>Number(v),KSFastComp=r=>r.comp,KSLiveStamp=m=>Math.max(Number(m.ksBoardAt)||0,Number(m.ksFastAt)||0),KSReconcileLive=(prior,next)=>next,KSFinalObservation=()=>false,teamInComp=(c,n)=>n;
`+extract+`const fresh=Date.now(),proxy={at:fresh,byName:{"A|B":[{hs:2,status:"live",comp:"caf.champions"}]}};
const nonRegional=canonicalDay([{comp:"eng.1",eid:"9",home:"A",away:"B",date:100,status:"upcoming",hs:NaN}],proxy,0,200);
assert.equal(nonRegional[0].status,"upcoming");assert.ok(Number.isNaN(nonRegional[0].hs));
const original={comp:"caf.champions",eid:"1",home:"A",away:"B",date:100,homeLogo:"raw.png",status:"upcoming",hs:NaN};
const result=canonicalDay([original,original,{...original,eid:"2",date:300}],proxy,0,200);
assert.equal(result.length,1);assert.equal(result[0].homeLogo,"official.png");assert.equal(result[0].leagueLogo,"league.png");assert.equal(result[0].status,"live");assert.equal(result[0].hs,2);assert.equal(original.status,"upcoming");assert.equal(original.homeLogo,"raw.png");KSLogoIndex={urls:{"https://a.espncdn.com/team.png":"logos/mirror/aaaaaaaaaaaaaaaaaaaaaaaa.png"},files:new Set(["logos/mirror/aaaaaaaaaaaaaaaaaaaaaaaa.png"])};assert.equal(KSLogoChoice(["logos/missing.png","https://a.espncdn.com/team.png"]),"logos/mirror/aaaaaaaaaaaaaaaaaaaaaaaa.png");assert.equal(KSLogoChoice([]),A);assert.equal(KSLogoCandidates({comp:"ksa.1",homeId:"2276",homeRaw:"Al Ittihad",homeLogo:"wrong.png"},"home")[0],"https://a.espncdn.com/i/teamlogos/soccer/500/2276.png");
`);
test(assert);console.log("DAY CONSISTENCY QA PASS");
