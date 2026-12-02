// Read-only public page structure probe; no new fixtures, no production writes.
import {performance} from "node:perf_hooks";
const targets=[
 ["btolat_day","https://mobile.btolat.com/match-score",["محمد الكواليني","235418","كأس الرابطة المصرية"]],
 ["btolat_detail","https://mobile.btolat.com/matches/details/235418",["ستاد برج العرب","محمد الكواليني","غزل المحلة"]],
 ["btolat_lineup","https://mobile.btolat.com/matches/lineup/235413",["زياد هيثم","البدلاء","طارق الأدور"]],
 ["winwin_day","https://www.winwin.com/كرة-قدم/مواعيد-ونتائج-مباريات-اليوم-بث-مباشر",["مباريات اليوم"]],
 ["winwin_detail","https://www.winwin.com/كرة-قدم/مباراة/شباب-بلوزداد-ضد-الجمارك-2026-12-01",["شباب بلوزداد","الجمارك","الملعب"]]
];
const blocked=new Set();
for(const [key,url,terms] of targets){
 const u=new URL(url);if(blocked.has(u.origin))continue;
 try{
 const start=performance.now(),r=await fetch(u,{signal:AbortSignal.timeout(15000)});
 if([401,403,429].includes(r.status))blocked.add(u.origin);
 const html=r.ok?await r.text():"";
 console.log("PROBE",JSON.stringify({key,status:r.status,elapsedMs:Math.round(performance.now()-start),bytes:Buffer.byteLength(html),url:r.url,contentType:r.headers.get("content-type"),structured:[...html.matchAll(/<script\b[^>]*(?:type=["']application\/(?:ld\+)?json["']|id=["']__NEXT_DATA__["'])[^>]*>/gi)].slice(0,8).map(x=>x[0].slice(0,220))}));
 for(const term of terms){let i=html.indexOf(term);if(i>=0)console.log("MARKUP",JSON.stringify({key,term,near:html.slice(Math.max(0,i-320),i+term.length+420).replace(/\s+/g," ")}));}
 if(key==="btolat_day")console.log("DETAIL_LINKS",JSON.stringify([...new Set([...html.matchAll(/href=["']([^"']*\/matches\/details\/\d+)["']/gi)].map(x=>x[1]))].slice(0,30)));
 }catch(e){console.log("PROBE_ERROR",JSON.stringify({key,error:e.message}))}
 await new Promise(r=>setTimeout(r,1500));
}
console.log("PROBE_END",JSON.stringify({blocked:[...blocked],writes:0}));
