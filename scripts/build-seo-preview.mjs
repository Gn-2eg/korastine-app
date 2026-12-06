import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import {metaTags, THEME_BOOT_SRC} from "./security-policies.mjs";
import {createHash} from "node:crypto";
process.env.TZ="Africa/Cairo";
const origin="https://korastine.de5.net";
const root=path.resolve("seo-preview");
const publish=process.argv.includes("--publish");
const builtAt=new Intl.DateTimeFormat("ar-EG",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Cairo"}).format(new Date());
const source=await fs.readFile("live.js","utf8");
const files=new Map();
const storage={getItem:()=>null,setItem:()=>{}};
const mockFetch=async url=>{
  if(typeof url!=="string"||!/^(?:fixtures\.json|egypt-fixtures\.json|logos\/mirror-index\.json|scoreboards\/\d{8}\.json)$/.test(url)) throw Error("External or unsupported request blocked");
  if(!files.has(url)) files.set(url,fs.readFile(url,"utf8").then(JSON.parse).catch(()=>null));
  const data=await files.get(url);
  return {ok:data!==null,status:data===null?404:200,json:async()=>structuredClone(data)};
};
const L=new Function("window","localStorage","fetch",source+";return window.KS_LIVE")({},storage,mockFetch);
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const dateKey=d=>L.dkey(d).replace(/^(\d{4})(\d{2})(\d{2})$/,"$1-$2-$3");
const dayLabel=d=>new Intl.DateTimeFormat("ar-EG",{dateStyle:"full",timeZone:"Africa/Cairo"}).format(d);
const timeLabel=d=>new Intl.DateTimeFormat("ar-EG",{hour:"numeric",minute:"2-digit",timeZone:"Africa/Cairo"}).format(d);
const compName=id=>id==="egylc"?"كأس العاصمة المصرية (كأس الرابطة)":L.COMPS.find(c=>c.id===id)?.name||"كرة القدم";
const known=new Set(["ft","live","upcoming","pp","cancelled","abandoned","suspended","awarded","timeTbd","conditional"]);
const state=m=>m.status==="ft"?"انتهت":m.status==="live"?"كانت جارية وقت تسجيل البيانات":m.status==="upcoming"?"الموعد المدرج":L.statusLabel(m.status)||"الحالة غير مؤكدة";
const result=m=>m.status==="ft"&&Number.isInteger(m.hs)&&Number.isInteger(m.as)&&m.hs>=0&&m.as>=0?m.hs+" – "+m.as:"";
// Stable source identity; do not encode the date or club names in public URLs.
const slug=m=>{
 const comp=m.comp==="egycap"?"egylc":m.comp;
 const source=String(m.source||"");
 const id=String(m.sourceId??m.eid??"");
 if(!comp||!source||!id||id.length>128)return null;
 return createHash("sha256").update(JSON.stringify([comp,source,id])).digest("hex").slice(0,24);
};
const example={comp:"egylc",source:"test",sourceId:"123",date:1,home:"A",away:"B"};
assert.equal(slug(example),slug({...example,date:2,home:"Renamed",comp:"egycap"}));
assert.notEqual(slug(example),slug({...example,sourceId:"124"}));
assert.notEqual(slug(example),slug({...example,source:"other"}));
assert.equal(slug({...example,sourceId:null}),null);
// Only explicitly verified cross-source identity aliases may be merged.
const aliases=JSON.parse(await fs.readFile("scripts/seo-identity-aliases.json","utf8"));
assert.ok(aliases&&aliases.version===1&&aliases.aliases&&typeof aliases.aliases==="object"&&!Array.isArray(aliases.aliases));
function resolveId(id,table){
 if(!id)return null;
 const seen=new Set();
 while(Object.hasOwn(table,id)){
   assert.ok(!seen.has(id),"cyclic identity alias");seen.add(id);
   id=table[id];assert.match(id,/^[a-f0-9]{24}$/);
 }
 return id;
}
for(const key of Object.keys(aliases.aliases)){assert.match(key,/^[a-f0-9]{24}$/);resolveId(key,aliases.aliases);}
const oldId=slug(example),newId=slug({...example,source:"other"});
assert.equal(resolveId(newId,{[newId]:oldId}),oldId);
assert.throws(()=>resolveId(oldId,{[oldId]:newId,[newId]:oldId}),/cyclic/);
const rank=m=>(m.ksStale?0:10)+(["ft","awarded","cancelled","abandoned"].includes(m.status)?4:m.status==="live"?2:0);
const style=`@font-face{font-family:Cairo;src:url(/legal/fonts/cairo-ar.woff2) format('woff2');font-weight:400 900;font-display:swap;unicode-range:U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFC}
@font-face{font-family:Cairo;src:url(/legal/fonts/cairo-lat.woff2) format('woff2');font-weight:400 900;font-display:swap;unicode-range:U+0000-024F}
@font-face{font-family:Changa;src:url(/legal/fonts/changa-ar.woff2) format('woff2');font-weight:600 800;font-display:swap;unicode-range:U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFC}
@font-face{font-family:Changa;src:url(/legal/fonts/changa-lat.woff2) format('woff2');font-weight:600 800;font-display:swap;unicode-range:U+0000-024F}
:root{color-scheme:dark;--bg:#060b10;--bg2:#0a1219;--surface:#0e1822;--surface2:#132230;--line:rgba(255,255,255,.08);--text:#eaf3f7;--muted:#8ba0ad;--green:#35e07d;--gold:#f3c455;--r:16px;--font:Cairo,system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;--display:Changa,Cairo,system-ui,sans-serif}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;min-height:100vh;color:var(--text);font-family:var(--font);font-size:17px;line-height:1.85;background:radial-gradient(1200px 600px at 85% -10%,rgba(53,224,125,.10),transparent 60%),radial-gradient(900px 500px at 10% 0%,rgba(243,196,85,.07),transparent 55%),var(--bg);-webkit-font-smoothing:antialiased}
main{width:min(100% - 32px,860px);margin:0 auto;padding:0 0 56px}
header{position:sticky;top:0;z-index:10;display:flex;align-items:center;gap:12px;margin:0 0 22px;padding:10px 16px;background:rgba(6,11,16,.9);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
header>a{display:flex;align-items:center;gap:10px;font-weight:900;font-size:16px;line-height:1.2;color:var(--text);text-decoration:none;white-space:nowrap}
header img{height:34px;width:auto;display:block;filter:drop-shadow(0 4px 14px rgba(243,196,85,.22))}
h1{font-family:var(--display);font-weight:800;font-size:clamp(22px,3.6vw,31px);line-height:1.4;margin:0 0 18px;text-wrap:balance}
nav{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}
nav a{display:inline-flex;align-items:center;font-size:13px;font-weight:800;line-height:1;padding:9px 15px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--muted);text-decoration:none}
nav a:hover{color:var(--text);border-color:rgba(53,224,125,.35)}
main>p:has(>a){display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 10px;padding:14px 16px;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);color:var(--muted);font-size:13px;font-weight:700;transition:border-color .15s,background .15s}
main>p:has(>a):hover{border-color:rgba(53,224,125,.35);background:var(--surface2)}
main>p:has(>a)>a{color:var(--text);font-weight:800;text-decoration:none;font-size:16px}
main>p:has(>a)>a:hover{color:var(--gold)}
main>p:not(:has(>a)){margin:0 0 12px;padding:12px 15px;border-radius:12px;background:rgba(243,196,85,.08);border:1px solid rgba(243,196,85,.28);color:#f7dfa6;font-size:14px;font-weight:700;line-height:1.8}
article{margin:12px 0;padding:16px;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);transition:border-color .15s,background .15s}
article:hover{border-color:rgba(255,255,255,.16)}
article>a:first-child{display:block;font-size:17px;font-weight:800;line-height:1.5;color:var(--text);text-decoration:none;margin:0 0 8px}
article>a:first-child:hover{color:var(--green)}
article>p:first-child{font-family:var(--display);font-weight:800;font-size:19px;line-height:1.45;color:var(--text);margin:0 0 10px}
article p{margin:0 0 6px;font-size:14px;color:var(--muted);line-height:1.7}
article p:last-child{margin-bottom:0}
article p bdi{color:var(--text);font-weight:800}
article time{color:var(--text);font-weight:700}
bdi{unicode-bidi:isolate}
footer{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;margin-top:28px;padding-top:18px;border-top:1px solid var(--line)}
footer p{margin:0;font-size:14px;font-weight:800}
footer a{display:inline-flex;align-items:center;color:#04120a;background:var(--green);text-decoration:none;padding:10px 16px;border-radius:999px;font-weight:900;font-size:13px;line-height:1}
footer a:hover{filter:brightness(1.07)}
small{display:block;color:var(--muted);font-size:12.5px;line-height:1.85;font-weight:600}
a:focus-visible{outline:2px solid var(--green);outline-offset:3px;border-radius:8px}
@media(max-width:620px){body{font-size:16px}main{width:min(100% - 24px,860px);padding:0 0 44px}header{padding:9px 12px;gap:8px}header>a{font-size:14px;gap:8px}header img{height:28px}h1{font-size:clamp(20px,5.6vw,25px);margin:0 0 14px}article{padding:14px;border-radius:14px}main>p:has(>a){padding:12px 14px;border-radius:14px}}
@media(max-width:360px){header{padding:8px;gap:6px}header>a{font-size:13px}header img{height:24px}article{padding:12px}main>p:has(>a)>a{font-size:15px}}
@media screen{html[data-theme="light"]{color-scheme:light;--bg:#eef2f0;--bg2:#e6ece9;--surface:#fff;--surface2:#eff4f1;--line:rgba(9,32,22,.13);--text:#0c1a13;--muted:#5a6f65;--green:#0e9a56;--gold:#a9770f}
html[data-theme="light"] body{background:radial-gradient(1200px 600px at 85% -10%,rgba(14,154,86,.10),transparent 60%),radial-gradient(900px 500px at 10% 0%,rgba(169,119,15,.09),transparent 55%),var(--bg)}
html[data-theme="light"] header{background:rgba(255,255,255,.9)}
html[data-theme="light"] header img{filter:drop-shadow(0 4px 12px rgba(169,119,15,.18))}
html[data-theme="light"] nav a:hover,html[data-theme="light"] main>p:has(>a):hover{border-color:rgba(14,154,86,.35)}
html[data-theme="light"] main>p:not(:has(>a)){background:rgba(169,119,15,.09);border-color:rgba(169,119,15,.32);color:#6b4a05}
html[data-theme="light"] article:hover{border-color:rgba(9,32,22,.22)}
html[data-theme="light"] footer a{color:#04120a}}
@media print{body{background:#fff;color:#111}header,footer{display:none}article{background:#fff;border-color:#ccc;break-inside:avoid}article p{color:#333}h1{font-size:18pt}a{color:#0f4a2e}}`;
const pages=new Map();
const jsonld=o=>'<script type="application/ld+json">'+JSON.stringify(o).replace(/</g,"\\u003c")+'</script>';
const og=(route,title,desc)=>'<meta property="og:type" content="website"><meta property="og:site_name" content="KORASTINE SPORTS | كورهسطين"><meta property="og:locale" content="ar_EG"><meta property="og:url" content="'+origin+route+'"><meta property="og:title" content="'+esc(title)+' | كورهسطين"><meta property="og:description" content="'+esc(desc)+'"><meta property="og:image" content="'+origin+'/app-512.png"><meta property="og:image:width" content="512"><meta property="og:image:height" content="512"><meta property="og:image:alt" content="شعار كورهسطين"><meta name="twitter:card" content="summary">';
const evStatus=m=>m.status==="ft"||m.status==="awarded"?"https://schema.org/EventCompleted":m.status==="cancelled"||m.status==="abandoned"?"https://schema.org/EventCancelled":m.status==="pp"||m.status==="suspended"?"https://schema.org/EventPostponed":"https://schema.org/EventScheduled";
function render(route,title,desc,body,extraHead,adSlot,target=pages,opts){assert.ok(!target.has(route),"duplicate URL "+route);target.set(route,'<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+metaTags("generated")+'<script src="'+THEME_BOOT_SRC+'"></script><title>'+esc(title)+' | كورهسطين</title><meta name="description" content="'+esc(desc)+'"><link rel="canonical" href="'+origin+route+'">'+(extraHead||"")+'<style>'+style+'</style></head><body><header><a href="/"><img src="/assets-crest-logo.png" alt="" width="176" height="119" decoding="async">كورهسطين KORASTINE</a></header><main>'+(opts&&opts.omitH1?'':'<h1><bdi>'+esc(title)+'</bdi></h1>')+body+(adSlot?'<div class="ks-ad-slot" data-ks-ad-slot="match" hidden></div>':'')+'<footer><p><a href="/">فتح تطبيق كورهسطين للنتائج المباشرة</a></p><small>هذه صفحة من بيانات المباريات المحفوظة، وليست بثًا لحظيًا. قد تتغير المواعيد أو النتائج. آخر إنشاء للصفحة: '+esc(builtAt)+' بتوقيت القاهرة.</small></footer></main>'+(adSlot?'<script src="/ads-config.js?v=1" defer></'+'script><script src="/ks-ads.js?v=1" defer></'+'script>':'')+'</body></html>');}
const today=new Date();today.setHours(12,0,0,0);
const days=[];
let count=0,partial=0,skipped=0,duplicates=0;
const byDay=new Map(),canonical=new Map();
for(let offset=-7;offset<=7;offset++){
 const d=new Date(today);d.setDate(d.getDate()+offset);
 const key=dateKey(d);assert.match(key,/^\d{4}-\d{2}-\d{2}$/);
 const data=await L.loadDay(d,false);
 if(data.errors)partial++;
 byDay.set(key,{d,data});
 for(const m of data.matches){
   if(!Number.isFinite(m.date)||dateKey(new Date(m.date))!==key||!m.home||!m.away||!m.comp||!known.has(m.status))continue;
   const id=resolveId(slug(m),aliases.aliases);if(!id){skipped++;continue;}
   const old=canonical.get(id);
   if(old){duplicates++;const a=rank(old),b=rank(m);if(a>b||a===b&&(!["timeTbd","conditional"].includes(old.status)||["timeTbd","conditional"].includes(m.status)))continue;}
   canonical.set(id,m);
 }
}
for(const [key,{d,data}] of byDay){
 const rows=[];
 for(const [id,m] of canonical){
   if(dateKey(new Date(m.date))!==key)continue;
   const route="/matches/"+id+"/";
   const name=m.home+" ضد "+m.away;
   const details=compName(m.comp)+" — "+dayLabel(new Date(m.date));
   const score=result(m);
   const penalty=score&&Number.isInteger(m.ph)&&Number.isInteger(m.pa)&&m.ph>=0&&m.pa>=0&&m.ph!==m.pa?"ركلات الترجيح: "+m.ph+" – "+m.pa:"";
   const timing=m.status==="timeTbd"||m.status==="conditional"?"لم يُؤكد الموعد":timeLabel(new Date(m.date))+" بتوقيت القاهرة";
   const summary='<article><p><bdi>'+esc(m.home)+'</bdi> — <bdi>'+esc(m.away)+'</bdi></p><p>'+esc(details)+'</p><p>'+((m.status==="timeTbd"||m.status==="conditional")?esc(timing):'<time datetime="'+new Date(m.date).toISOString()+'">'+esc(timing)+'</time>')+'</p><p>'+esc(state(m))+(score?' · <bdi>'+esc(score)+'</bdi>':'')+'</p>'+(penalty?'<p>'+esc(penalty)+'</p>':'')+(m.ksStale?'<p>هذه البيانات محفوظة وقد لا تعكس آخر تحديث.</p>':'')+(m.venue?'<p>الملعب: '+esc(m.venue)+'</p>':'')+'</article>';
   const desc=details+"؛ "+state(m)+(score?"، النتيجة "+score:"، "+timing);
   const ld={"@context":"https://schema.org","@type":"SportsEvent","name":name,"description":desc,"sport":"Soccer","startDate":new Date(m.date).toISOString(),"eventStatus":evStatus(m),"url":origin+route,"homeTeam":{"@type":"SportsTeam","name":m.home},"awayTeam":{"@type":"SportsTeam","name":m.away},...(m.venue?{"location":{"@type":"Place","name":m.venue}}:{})};
   render(route,name+" – "+key,desc,'<nav><a href="/scores/'+key+'/">كل مباريات هذا اليوم</a></nav>'+summary,jsonld(ld)+og(route,name+" – "+key,desc),true);
   rows.push('<article><a href="'+route+'"><bdi>'+esc(name)+'</bdi></a><p>'+esc(compName(m.comp))+' · '+esc(timing)+' · '+esc(state(m))+(score?' · <bdi>'+esc(score)+'</bdi>':'')+'</p></article>');
   count++;
 }
 if(!rows.length)continue;
 const route="/scores/"+key+"/";
 const title="نتائج ومواعيد مباريات "+dayLabel(d);
 const crumb=jsonld({"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"جدول المباريات","item":origin+"/scores/"},{"@type":"ListItem","position":2,"name":title,"item":origin+route}]});
 render(route,title,title+" بتوقيت القاهرة، مع تفاصيل المباريات والنتائج المسجلة.",'<nav><a href="/scores/">جدول المباريات حسب التاريخ</a></nav>'+(data.errors?'<p>بعض البطولات غير متاحة في هذه النسخة من البيانات.</p>':'')+(data.stale?'<p>تتضمن الصفحة بيانات محفوظة قد لا تعكس آخر تحديث.</p>':'')+rows.join(""),crumb);
 days.push({route,label:dayLabel(d),key,count:rows.length});
}
assert.ok(count>0&&days.length>0,"No matches: refusing to produce empty sitemap");
render("/scores/","جدول نتائج ومواعيد مباريات كرة القدم","تصفح نتائج ومواعيد كرة القدم حسب التاريخ بتوقيت القاهرة.",days.map(d=>'<p><a href="'+d.route+'">'+esc(d.label)+'</a> ('+d.count+' مباراة)</p>').join(""));

/* Team pages: one per competition + ESPN team id.
 * The competition is part of the key on purpose: the same club name shows up in
 * more than one league, and the crest work already keys on comp:espnId.
 * Held out of the sitemap while the shape is unreviewed, and marked
 * noindex,follow, so they are linked from the app but not offered for crawling.
 * Every number on the page comes from a scoreboard match; nothing is derived
 * from form or expected results. */
const teamPages=new Map();
const byTeam=new Map();
const seenMatch=new Set();
/* Seed from the current window first: it also carries the fixtures and Egyptian
 * feeds that do not live in scoreboards/, so a club that only appears there
 * still gets a page. */
for(const m of canonical.values()){
  if(!Number.isFinite(m.date)||!m.comp||!known.has(m.status))continue;
  const id=resolveId(slug(m),aliases.aliases);if(!id||seenMatch.has(id))continue;seenMatch.add(id);
  for(const side of ["home","away"]){
    const tid=m[side+"Id"];if(!tid)continue;
    const k=m.comp+"-"+String(tid);
    let t=byTeam.get(k);
    if(!t){t={comp:m.comp,id:String(tid),name:m[side],logo:m[side+"Logo"]||"",rows:new Map()};byTeam.set(k,t);}
    t.rows.set(id,{m,side,date:m.date});
  }
}
const scoreboardDays=(await fs.readdir("scoreboards")).map(f=>/^(\d{4})(\d{2})(\d{2})\.json$/.exec(f)).filter(Boolean).map(m=>m[1]+"-"+m[2]+"-"+m[3]).sort();
for(const key of scoreboardDays){
  const data=await L.loadDay(new Date(key+"T12:00:00Z"),false);
  for(const m of data.matches||[]){
    if(!Number.isFinite(m.date)||!m.comp||!known.has(m.status))continue;
    const id=resolveId(slug(m),aliases.aliases);if(!id)continue;
    if(seenMatch.has(id))continue;seenMatch.add(id);
    for(const side of ["home","away"]){
      const tid=m[side+"Id"];if(!tid)continue;
      const k=m.comp+"-"+String(tid);
      let t=byTeam.get(k);
      if(!t){t={comp:m.comp,id:String(tid),name:m[side],logo:m[side+"Logo"]||"",rows:new Map()};byTeam.set(k,t);}
      t.rows.set(id,{m,side,date:m.date});
    }
  }
}
const teamForm=t=>{
  const done=[...t.rows.values()].filter(({m})=>m.status==="ft"&&Number.isInteger(m.hs)&&Number.isInteger(m.as)).sort((a,b)=>b.date-a.date).slice(0,5);
  return done.map(({m,side})=>{
    const gf=side==="home"?m.hs:m.as,ga=side==="home"?m.as:m.hs;
    return gf>ga?"ف":gf===ga?"ت":"خ";
  });
};
const teamRoute=(t)=>"/team/"+t.comp+"-"+t.id+"/";
const formWord={ف:"فوز",ت:"تعادل",خ:"خسارة"};
const formClass={ف:"w",ت:"d",خ:"l"};
/* Design pass George asked for on 2026-12-06: the page should read like a club page in the
 * site's own language, not a data dump. The new layout is switched on per team key so one
 * page can be reviewed before it goes across the rest. Every number on it is a count or a
 * value taken from a recorded match, and a section with nothing in it is not rendered. */
/* Competitions whose teams are national teams, by the app's own competition id. */
const NATIONAL_COMPS=new Set(["uefa.nations","fifa.friendly"]);
/* Arabic names for national teams, keyed by the provider's English name. The app's own
 * name map has no national-team entries, and these pages are the only place they show. */
const NATIONAL_AR=(await fs.readFile("scripts/national-names-ar.json","utf8").then(JSON.parse).catch(()=>({})))||{};
const arName=(name,national)=>national&&NATIONAL_AR[name]?NATIONAL_AR[name]:name;
const TEAM_PAGE_V2=new Set(["eng.1-368"]);
/* George approved the club-page layout on 2026-12-06; every team page renders it now.
 * The set stays as the per-page override used while the design was on trial, and
 * TEAM_V2_ALL=false puts the whole site back on the previous layout. */
const TEAM_V2_ALL=true;
const useTeamV2=t=>TEAM_V2_ALL||TEAM_PAGE_V2.has(t.comp+"-"+t.id);
const teamStyleV2=':root{--w:#35e07d;--wbg:rgba(53,224,125,.14);--d:#f3c455;--dbg:rgba(243,196,85,.14);--l:#ff5d5d;--lbg:rgba(255,93,93,.14)}'
 +'html[data-theme="light"]{--w:#0e9a56;--wbg:rgba(14,154,86,.12);--d:#a9770f;--dbg:rgba(169,119,15,.12);--l:#d02b2b;--lbg:rgba(208,43,43,.12)}'
 +'.t-hero{margin:0 0 8px;padding:18px;background:var(--surface);border:1px solid var(--line);border-radius:var(--r)}'
 +'.t-idrow{display:flex;align-items:center;gap:16px}'
 +'.t-crest{flex:0 0 auto;width:84px;height:84px;display:grid;place-items:center;background:var(--surface2);border:1px solid var(--line);border-radius:20px}'
 +'.t-crest img{width:60px;height:60px;object-fit:contain;display:block}'
 +'.t-idtext{min-width:0}'
 +'.t-eyebrow{margin:0 0 2px;font-size:12px;font-weight:800;color:var(--muted)}'
 +'.t-name{margin:0;font-family:var(--display);font-size:clamp(24px,5.4vw,34px);line-height:1.25;font-weight:800}'
 +'.t-comp{margin:2px 0 0;font-size:14px;font-weight:800;color:var(--green)}'
 +'.t-stats{list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(58px,1fr));gap:6px;margin:16px 0 0;padding:0}'
 +'.t-stats li{padding:9px 4px;text-align:center;background:var(--surface2);border:1px solid var(--line);border-radius:12px}'
 +'.t-stats b{display:block;font-family:var(--display);font-size:21px;line-height:1.2;font-weight:800}'
 +'.t-stats span{display:block;font-size:11.5px;font-weight:700;color:var(--muted)}'
 +'.t-formline{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:12px 0 0;font-size:12.5px;font-weight:800;color:var(--muted)}'
 +'.t-pill{padding:4px 9px;border-radius:999px;font-size:11.5px;font-weight:900}'
 +'.t-pill--w{color:var(--w);background:var(--wbg)}.t-pill--d{color:var(--d);background:var(--dbg)}.t-pill--l{color:var(--l);background:var(--lbg)}'
 +'.t-caption{margin:12px 0 0;font-size:12px;line-height:1.75;color:var(--muted);font-weight:700}'
 +'.t-h{display:flex;align-items:center;gap:8px;margin:26px 0 10px;font-family:var(--display);font-size:19px;font-weight:800}'
 +'.t-count{font-family:var(--font);font-size:11.5px;font-weight:900;color:var(--muted);background:var(--surface2);border:1px solid var(--line);border-radius:999px;padding:1px 9px}'
 +'.t-h a{color:inherit;text-decoration:none}'
 +'.t-cal{list-style:none;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin:14px 0 0;padding:0}'
 +'.t-dow{font-size:10.5px;font-weight:800;color:var(--muted);text-align:center;padding:0 0 2px}'
 +'.t-day{min-height:64px;padding:6px;background:var(--surface);border:1px solid var(--line);border-radius:12px;text-align:center}'
 +'.t-day b{display:block;font-family:var(--display);font-size:15px;font-weight:800}'
 +'.t-day small{display:block;font-size:10px;font-weight:700;color:var(--muted);line-height:1.4}'
 +'.t-day a{display:block;color:inherit;text-decoration:none}'
 +'.t-day--off{opacity:.45}'
 +'.t-day--pad{background:transparent;border:0}'
 +'.t-hint{margin:-4px 0 10px;font-size:11.5px;font-weight:700;color:var(--muted)}'
 +'.t-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}'
 +'.t-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 12px;background:var(--surface);border:1px solid var(--line);border-radius:14px}'
 +'.t-row--res{grid-template-columns:auto minmax(0,1fr) auto auto}'
 +'.t-when{display:grid;place-items:center;min-width:46px;padding:5px 8px;background:var(--surface2);border:1px solid var(--line);border-radius:10px}'
 +'.t-when b{font-family:var(--display);font-size:16px;line-height:1.1;font-weight:800}'
 +'.t-when i{font-style:normal;font-size:10.5px;font-weight:700;color:var(--muted)}'
 +'.t-who{display:flex;align-items:center;gap:8px;min-width:0}'
 +'.t-mini{flex:0 0 auto;width:22px;height:22px;object-fit:contain;display:block}'
 +'.t-nm{min-width:0;display:block}'
 +'.t-nm a{color:inherit;text-decoration:none}'
 +'.t-nm bdi{display:block;font-size:14.5px;font-weight:800;line-height:1.5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
 +'.t-nm small{display:block;font-size:11.5px;font-weight:700;color:var(--muted);line-height:1.5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
 +'.t-tag{font-size:11px;font-weight:800;color:var(--muted);background:var(--surface2);border:1px solid var(--line);border-radius:999px;padding:4px 9px;white-space:nowrap}'
 +'.t-res{font-size:11px;font-weight:900;border-radius:999px;padding:4px 10px;white-space:nowrap}'
 +'.t-res--w{color:var(--w);background:var(--wbg)}.t-res--d{color:var(--d);background:var(--dbg)}.t-res--l{color:var(--l);background:var(--lbg)}'
 +'.t-score{font-family:var(--display);font-size:16px;font-weight:800;font-variant-numeric:tabular-nums;background:var(--surface2);border:1px solid var(--line);border-radius:10px;padding:3px 10px;white-space:nowrap}'
 +'.t-grid{list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:8px;margin:0;padding:0}'
 +'.t-card{min-width:0}'
 +'.t-card a{display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--surface);border:1px solid var(--line);border-radius:14px;color:inherit;text-decoration:none}'
 +'.t-card .t-crest{width:40px;height:40px;border-radius:12px}'
 +'.t-card .t-crest img{width:28px;height:28px}'
 +'.t-card .t-nm bdi{font-size:13.5px;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere;line-height:1.45}'
 +'.t-card .t-nm small{font-size:11px}'
 +'@media(max-width:520px){.t-hero{padding:14px;border-radius:14px}.t-crest{width:68px;height:68px;border-radius:16px}.t-crest img{width:48px;height:48px}.t-row{padding:9px 10px;border-radius:12px;gap:8px}.t-stats b{font-size:18px}.t-stats span{font-size:10.5px}.t-nm bdi{font-size:13.5px}.t-score{font-size:15px;padding:3px 8px}.t-when{min-width:42px;padding:4px 6px}}';
/* A crest renders only when the data points at a file we host: these pages are img-src 'self'. */
const localLogo=l=>{const s=String(l||"");if(!s||/^https?:/i.test(s))return null;return "/"+s.replace(/^\/+/,"")};
const dayParts=ts=>{const d=new Date(ts);return{d:new Intl.DateTimeFormat("ar-EG",{day:"numeric",timeZone:"Africa/Cairo"}).format(d),m:new Intl.DateTimeFormat("ar-EG",{month:"long",timeZone:"Africa/Cairo"}).format(d)}};
for(const t of [...byTeam.values()].sort((a,b)=>b.rows.size-a.rows.size)){
  const route=teamRoute(t);
  const rows=[...t.rows.values()].sort((a,b)=>b.date-a.date);
  const done=rows.filter(({m})=>m.status==="ft"&&Number.isInteger(m.hs)&&Number.isInteger(m.as));
  const upcoming=rows.filter(({m})=>["upcoming","timeTbd","conditional"].includes(m.status)).sort((a,b)=>a.date-b.date).slice(0,5);
  const form=teamForm(t);
  const comp=compName(t.comp);
  const first=new Date(Math.min(...rows.map(r=>r.date))),last=new Date(Math.max(...rows.map(r=>r.date)));
  const windowNote="البيانات المتاحة تغطي من "+dayLabel(first)+" إلى "+dayLabel(last)+".";
  const displayName=arName(t.name,NATIONAL_COMPS.has(t.comp));
  const title=displayName+" – "+comp;
  const desc=displayName+" في "+comp+"، نتائج ومواعيد المباريات المسجلة في كورهسطين.";
  const ld={"@context":"https://schema.org","@type":"SportsTeam","name":t.name,"sport":"Soccer","url":origin+route,...(t.logo?{"logo":origin+"/"+t.logo.replace(/^\/+/,"")}:{}),"memberOf":{"@type":"SportsOrganization","name":comp}};
  if(useTeamV2(t)){
    const sideScore=(m,side)=>side==="home"?[m.hs,m.as]:[m.as,m.hs];
    const wins=done.filter(({m,side})=>{const[gf,ga]=sideScore(m,side);return gf>ga}).length;
    const draws=done.filter(({m,side})=>{const[gf,ga]=sideScore(m,side);return gf===ga}).length;
    const losses=done.length-wins-draws;
    const crestPath=localLogo(t.logo);
    const when=m=>{const p=dayParts(m.date);return '<span class="t-when"><b>'+esc(p.d)+'</b><i>'+esc(p.m)+'</i></span>'};
    const who=(m,side,sub)=>{
      const other=side==="home"?m.away:m.home;
      const mid=resolveId(slug(m),aliases.aliases);
      const inner='<bdi>'+esc("ضد "+arName(other,NATIONAL_COMPS.has(t.comp)))+'</bdi>';
      const name=mid&&pages.has("/matches/"+mid+"/")?'<a href="/matches/'+mid+'/">'+inner+'</a>':inner;
      const logo=localLogo(side==="home"?m.awayLogo:m.homeLogo);
      return '<span class="t-who">'+(logo?'<img class="t-mini" src="'+esc(logo)+'" alt="" width="22" height="22" loading="lazy">':'')
        +'<span class="t-nm">'+name+'<small>'+sub+'</small></span></span>';
    };
    const sameComp=m=>compName(m.comp)===comp;
    const fixRow=({m,side})=>{
      const kick=m.status==="timeTbd"||m.status==="conditional"?"الموعد غير مؤكد":timeLabel(new Date(m.date));
      return '<li class="t-row">'+when(m)+who(m,side,esc(kick)+(sameComp(m)?'':' · '+esc(compName(m.comp))))
        +'<span class="t-tag">'+esc(state(m))+'</span></li>';
    };
    const resRow=({m,side})=>{
      const[gf,ga]=sideScore(m,side);
      const has=Number.isInteger(gf)&&Number.isInteger(ga)&&gf>=0&&ga>=0;
      const key=has?(gf>ga?"ف":gf===ga?"ت":"خ"):"";
      return '<li class="t-row t-row--res">'+when(m)+who(m,side,esc(side==="home"?"على أرضه":"خارج الأرض")+(sameComp(m)?'':' · '+esc(compName(m.comp))))
        +(has?'<span class="t-res t-res--'+formClass[key]+'">'+esc(formWord[key])+'</span>':'')
        +'<span class="t-score">'+(has?'<bdi dir="ltr">'+esc(gf+" – "+ga)+'</bdi>':esc(state(m)))+'</span></li>';
    };
    const stats='<ul class="t-stats"><li><b>'+rows.length+'</b><span>مسجلة</span></li><li><b>'+done.length+'</b><span>منتهية</span></li>'
      +(done.length?'<li><b>'+wins+'</b><span>فوز</span></li><li><b>'+draws+'</b><span>تعادل</span></li><li><b>'+losses+'</b><span>خسارة</span></li>':'')
      +'</ul>';
    const formHtml=form.length?'<p class="t-formline">آخر '+form.length+': '+form.map(f=>'<span class="t-pill t-pill--'+formClass[f]+'">'+esc(formWord[f])+'</span>').join("")+'</p>':'';
    const body='<nav><a href="/scores/">جدول المباريات حسب التاريخ</a><a href="/">التطبيق</a></nav>'
      +'<section class="t-hero"><div class="t-idrow">'
      +(crestPath?'<span class="t-crest"><img src="'+esc(crestPath)+'" alt="" width="60" height="60"></span>':'')
      +'<div class="t-idtext"><p class="t-eyebrow">'+(NATIONAL_COMPS.has(t.comp)?'صفحة منتخب':'صفحة فريق')+'</p><h1 class="t-name"><bdi>'+esc(displayName)+'</bdi></h1><p class="t-comp">'+esc(comp)+'</p></div>'
      +'</div>'
      +(rows.length?stats+formHtml+'<p class="t-caption">'+(form.length?'الأرقام من المباريات المسجلة عندنا فقط، وآخر '+form.length+' نتائج بالترتيب من الأحدث، مش سجل الموسم الكامل.':'الأرقام من المباريات المسجلة عندنا فقط، ولسه مفيش نتائج منتهية لهذا الفريق، فمفيش سجل موسم نحسبه.')+'</p>'
        :'<p class="t-caption">مفيش مباريات مسجلة لهذا الفريق في البيانات المتاحة.</p>')
      +'</section>'
      +(upcoming.length?'<h2 class="t-h">المواعيد القادمة<span class="t-count">'+upcoming.length+'</span></h2><ol class="t-list">'+upcoming.map(fixRow).join("")+'</ol>':'')
      +(done.length?'<h2 class="t-h">آخر النتائج<span class="t-count">'+Math.min(done.length,10)+'</span></h2><small class="t-hint">النتيجة بنتيجة الفريق أولًا.</small><ol class="t-list">'+done.slice(0,10).map(resRow).join("")+'</ol>':'')
      +'<small>'+esc(windowNote)+' الصفحة تعرض فقط مباريات مسجلة في بيانات كورهسطين، ولا تُحسب نتائج متوقعة.</small>';
    render(route,title,desc,body,jsonld(ld)+og(route,title,desc)+'<meta name="robots" content="noindex,follow"><style>'+teamStyleV2+'</style>',false,teamPages,{omitH1:true});
    continue;
  }
  const crest=t.logo?'<img src="/'+esc(t.logo.replace(/^\/+/,""))+'" alt="" width="72" height="72" style="width:72px;height:72px;object-fit:contain;display:block;margin:0 0 12px">':'';
  const rowHtml=({m,side})=>{
    const mid=resolveId(slug(m),aliases.aliases);
    const other=side==="home"?m.away:m.home;
    const played=["ft","live","awarded"].includes(m.status);
    const gf=side==="home"?m.hs:m.as,ga=side==="home"?m.as:m.hs;
    /* A score is only shown when the match actually has one: upcoming fixtures
     * carry 0-0 placeholders from the source and must never be printed as a result. */
    const score=played&&Number.isInteger(gf)&&Number.isInteger(ga)&&gf>=0&&ga>=0?gf+" – "+ga:"";
    const label=(side==="home"?"ضد ":"خارج الأرض ضد ")+other;
    const inner='<bdi>'+esc(label)+'</bdi>';
    const link=mid&&pages.has("/matches/"+mid+"/")?'<a href="/matches/'+mid+'/">'+inner+'</a>':inner;
    return '<article><p>'+link+'</p><p>'+esc(compName(m.comp))+' · '+esc(dayLabel(new Date(m.date)))+'</p>'+(score?'<p><bdi>'+esc(score)+'</bdi> · '+esc(state(m))+'</p>':'<p>'+esc(state(m))+'</p>')+'</article>';
  };
  const body='<nav><a href="/scores/">جدول المباريات حسب التاريخ</a><a href="/">التطبيق</a></nav>'
    +'<article>'+crest+'<p><bdi>'+esc(t.name)+'</bdi></p><p>'+esc(comp)+'</p>'
    +'<p>مباريات مسجلة: '+rows.length+' · نتائج منتهية: '+done.length+'</p>'
    +(form.length?'<p>آخر '+form.length+': '+form.map(f=>esc(formWord[f])).join(" · ")+'</p>':'')
    +'</article>'
    +(upcoming.length?'<h2>المواعيد القادمة</h2>'+upcoming.map(rowHtml).join(""):'<h2>المواعيد القادمة</h2><p>لا توجد مواعيد قادمة لهذا الفريق في البيانات المتاحة.</p>')
    +(done.length?'<h2>آخر النتائج</h2>'+done.slice(0,10).map(rowHtml).join(""):'<h2>آخر النتائج</h2><p>لا توجد نتائج مسجلة لهذا الفريق في البيانات المتاحة.</p>')
    +'<small>'+esc(windowNote)+' الصفحة تعرض فقط مباريات مسجلة في بيانات كورهسطين، ولا تُحسب نتائج متوقعة.</small>';
  render(route,title,desc,body,jsonld(ld)+og(route,title,desc)+'<meta name="robots" content="noindex,follow">',false,teamPages);
}
/* One index over the team pages we actually built. It is the app's entry point and
 * the only place a team link can come from, so a link can never point at a page
 * that was not generated. Also held out of the index while the shape is unreviewed. */
const teamList=[...byTeam.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name),"ar"));
const teamByComp=new Map();
for(const t of teamList){if(!teamByComp.has(t.comp))teamByComp.set(t.comp,[]);teamByComp.get(t.comp).push(t);}
const teamCard=(t,withComp=true)=>{const lp=localLogo(t.logo);const nm=arName(t.name,NATIONAL_COMPS.has(t.comp));
  return '<li class="t-card"><a href="'+teamRoute(t)+'">'
  +(lp?'<span class="t-crest"><img src="'+esc(lp)+'" alt="" width="28" height="28" loading="lazy"></span>':'')
  +'<span class="t-nm"><bdi>'+esc(nm)+'</bdi>'+(withComp?'<small>'+esc(compName(t.comp))+'</small>':'')+'</span></a></li>'};
const pageHead=(eyebrow,h1,sub)=>'<nav><a href="/scores/">جدول المباريات حسب التاريخ</a><a href="/">التطبيق</a></nav>'
  +'<section class="t-hero"><div class="t-idtext"><p class="t-eyebrow">'+esc(eyebrow)+'</p><h1 class="t-name">'+h1+'</h1>'
  +'<p class="t-comp">'+sub+'</p></div></section>';
const pageExtra=(route,title,desc)=>og(route,title,desc)+'<meta name="robots" content="noindex,follow">'+'<style>'+teamStyleV2+'</style>';
const teamIndexBody='<nav><a href="/scores/">جدول المباريات حسب التاريخ</a><a href="/">التطبيق</a></nav>'
  +'<section class="t-hero"><div class="t-idtext"><p class="t-eyebrow">كل الفرق</p><h1 class="t-name">صفحات الفرق</h1>'
  +'<p class="t-comp">'+teamList.length+' فريق في '+teamByComp.size+' بطولة مسجلة، من '+L.COMPS.length+' بطولة في التطبيق</p>'
  +'<p class="t-caption">صفحة واحدة لكل فريق، مبنية من المباريات المسجلة في بيانات كورهسطين. اختر بطولة ثم فريقًا.</p></div></section>'
  /* Every competition the app covers is listed, so the structure is complete even where
   * no team has a page yet. A competition with no pages gets no link and says so. */
  +[...new Set(L.COMPS.map(c=>c.id))].sort((a,b)=>compName(a).localeCompare(compName(b),"ar")).map(compId=>{
    const teams=[...(teamByComp.get(compId)||[])].sort((a,b)=>String(a.name).localeCompare(String(b.name),"ar"));
    const head=teams.length
      ?'<h2 class="t-h"><a href="/team/league/'+esc(compId)+'/">'+esc(compName(compId))+'</a><span class="t-count">'+teams.length+'</span></h2>'
      :'<h2 class="t-h">'+esc(compName(compId))+'<span class="t-count">0</span></h2>';
    const grid=teams.length
      ?'<ul class="t-grid">'+teams.map(teamCard).join("")+'</ul>'
      :'<p class="t-caption">مفيش فرق مسجلة في البيانات المتاحة لهذه البطولة لحد الآن.</p>';
    return head+grid}).join("")
  +'<small class="t-caption">الصفحات تعرض فقط مباريات مسجلة في بيانات كورهسطين، ولا تُحسب نتائج متوقعة.</small>';
/* One index per competition, a national-team index and the match calendar. They hang off
 * /team/ and /matches/calendar/, stay out of the sitemap, and every link points at a page
 * that was actually generated. */
for(const [compId,teams] of teamByComp){
  const sorted=[...teams].sort((a,b)=>String(a.name).localeCompare(String(b.name),"ar"));
  const route="/team/league/"+compId+"/";
  const name=compName(compId);
  const title="فرق "+name;
  const desc="كل فرق "+name+" في كورهسطين، صفحة لكل فريق من المباريات المسجلة.";
  const body=pageHead("كل فرق البطولة",'فرق '+esc(name),sorted.length+' فريق في '+esc(name)+'، كل فريق بصفحته')
    +'<ul class="t-grid">'+sorted.map(t=>teamCard(t,false)).join("")+'</ul>'
    +'<small class="t-caption">الصفحات تعرض فقط مباريات مسجلة في بيانات كورهسطين، ولا تُحسب نتائج متوقعة.</small>';
  render(route,title,desc,body,pageExtra(route,title,desc),false,teamPages,{omitH1:true});
}
const nationalTeams=teamList.filter(t=>NATIONAL_COMPS.has(t.comp));
if(nationalTeams.length){
  const byComp=new Map();
  for(const t of nationalTeams){if(!byComp.has(t.comp))byComp.set(t.comp,[]);byComp.get(t.comp).push(t);}
  const route="/team/national/";
  const title="صفحات المنتخبات";
  const desc="صفحة لكل منتخب في كورهسطين، من المباريات المسجلة في البطولات الوطنية.";
  const body=pageHead("المنتخبات",'صفحات المنتخبات',nationalTeams.length+' منتخب في '+byComp.size+' بطولة')
    +[...byComp.entries()].sort((a,b)=>compName(a[0]).localeCompare(compName(b[0]),"ar")).map(([compId,teams])=>
      '<h2 class="t-h">'+esc(compName(compId))+'<span class="t-count">'+teams.length+'</span></h2><ul class="t-grid">'
      +[...teams].sort((a,b)=>String(a.name).localeCompare(String(b.name),"ar")).map(t=>teamCard(t,false)).join("")+'</ul>').join("")
    +'<small class="t-caption">الصفحات تعرض فقط مباريات مسجلة في بيانات كورهسطين، ولا تُحسب نتائج متوقعة.</small>';
  render(route,title,desc,body,pageExtra(route,title,desc),false,teamPages,{omitH1:true});
}
/* Month grid over the days we actually hold, linking each covered day to its page. */
if(days.length){
  const withData=new Map(days.map(d=>[d.key,d]));
  const today=new Date();today.setHours(12,0,0,0);
  const year=today.getFullYear(),month=today.getMonth();
  const firstDow=new Date(year,month,1).getDay(),lastDay=new Date(year,month+1,0).getDate();
  const monthLabel=new Intl.DateTimeFormat("ar-EG",{month:"long",year:"numeric",timeZone:"Africa/Cairo"}).format(today);
  const cells=[];
  const dow=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  for(const n of dow) cells.push('<li class="t-dow">'+n+'</li>');
  for(let i=0;i<firstDow;i++) cells.push('<li class="t-day t-day--pad"></li>');
  for(let d=1;d<=lastDay;d++){
    const key=dateKey(new Date(year,month,d));
    const hit=withData.get(key);
    cells.push(hit
      ?'<li class="t-day"><a href="'+esc(hit.route)+'"><b>'+d+'</b><small>'+hit.count+' مباراة</small></a></li>'
      :'<li class="t-day t-day--off"><b>'+d+'</b><small>بدون بيانات</small></li>');
  }
  const route="/matches/calendar/";
  const title="جدول المباريات";
  const desc="تقويم الشهر: الأيام المسجلة عندنا في كورهسطين، ولكل يوم صفحة بمبارياته.";
  const body=pageHead("تقويم المباريات",'جدول المباريات',esc(monthLabel)+' · '+days.length+' يوم مسجل')
    +'<ul class="t-cal">'+cells.join("")+'</ul>'
    +'<p class="t-caption">الأيام اللي عندنا بيانات لها بس بتفتح. الأيام التانية مالهاش صفحة، ومش بنعرض فيها صفر مباريات كأنه نتيجة.</p>';
  render(route,title,desc,body,pageExtra(route,title,desc),false,teamPages,{omitH1:true});
}
render("/team/","صفحات الفرق","صفحة لكل فريق في كورهسطين، بكل المباريات المسجلة له في البطولات المتاحة.",teamIndexBody,og("/team/","صفحات الفرق","صفحة لكل فريق في كورهسطين، بكل المباريات المسجلة له في البطولات المتاحة.")+'<meta name="robots" content="noindex,follow">'+'<style>'+teamStyleV2+'</style>',false,teamPages,{omitH1:true});
/* Manifest of the same keys, so the app only ever links to pages that exist. */
const teamManifest={v:1,at:dateKey(new Date()),keys:[...byTeam.values()].map(t=>t.comp+"-"+t.id)};
await fs.mkdir(root,{recursive:true});
await fs.writeFile(path.join(root,"team-index.json"),JSON.stringify(teamManifest));

for(const [route,html] of pages){
 for(const m of html.matchAll(/href="(\/[^"]*)"/g)) assert.ok(m[1]==="/"||pages.has(m[1]),"broken internal link "+m[1]);
 assert.ok(html.includes('<link rel="canonical" href="'+origin+route+'">'));
 const scriptFree=html.replace(/<script type="application\/ld\+json">.*?<\/script>/gs,"").replace(/<script src="\/(ads-config|ks-ads)\.js\?v=1" defer><\/script>/g,"").replace('<script src="'+THEME_BOOT_SRC+'"></script>',"");
 assert.ok(!/<script\b/i.test(scriptFree),"unexpected script");
 const dest=path.join(root,route.slice(1),"index.html");
 await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,html);
}
for(const [route,html] of teamPages){
 for(const m of html.matchAll(/href="(\/[^"]*)"/g)) assert.ok(m[1]==="/"||pages.has(m[1])||teamPages.has(m[1]),"broken internal link "+m[1]);
 assert.ok(html.includes('<link rel="canonical" href="'+origin+route+'">'));
 assert.ok(html.includes('<meta name="robots" content="noindex,follow">'),"team page must stay out of the index for now");
 assert.ok(!pages.has(route),"team page must not be a sitemap entry");
 const dest=path.join(root,route.slice(1),"index.html");
 await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,html);
}
// Render explicitly verified legacy identities using their current canonical page.
// Kept out of the archive rows and sitemap; only materialized when the target is generated.
const legacyPages=new Map();
for(const id of Object.keys(aliases.aliases)){
 const target=resolveId(id,aliases.aliases),route="/matches/"+id+"/",canonicalRoute="/matches/"+target+"/";
 assert.ok(!pages.has(route),"legacy alias must not be indexed");
 if(!pages.has(canonicalRoute))continue;
 const html=pages.get(canonicalRoute);
 assert.ok(html.includes('<link rel="canonical" href="'+origin+canonicalRoute+'">'));
 legacyPages.set(route,html);
 const dest=path.join(root,route.slice(1),"index.html");
 await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,html);
}
// lastmod is the day the file was generated; it must never be a future date.
const builtKey=dateKey(new Date());
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+["/","/about/",...pages.keys()].map(r=>"<url><loc>"+esc(origin+r)+"</loc><lastmod>"+builtKey+"</lastmod></url>").join("\n")+"\n</urlset>\n";
await fs.writeFile(path.join(root,"sitemap.xml"),sitemap);
const about=await fs.readFile("about/index.html","utf8");
assert.ok(about.includes(origin+"/about/")&&about.includes("م / جورج نبيل"),"invalid founder page");
await fs.mkdir(path.join(root,"about"),{recursive:true});
await fs.writeFile(path.join(root,"about","index.html"),about);
const home=await fs.readFile("index.html","utf8");
assert.match(home,/<a\b[^>]*href="scores\/"[^>]*>/,"homepage must link to scores index");
// This copy sits one directory below the site root, so the homepage's relative
// "fonts.css" would resolve to /seo-preview/fonts.css and the copy would render
// in fallback fonts. Point that single link at the site root; everything else in
// the copy stays exactly as the homepage ships it.
const homeCopy=home.replace(/href="fonts\.css(\?[^"]*)?"/g,'href="/fonts.css$1"');
assert.notEqual(homeCopy,home,"homepage must link the self-hosted fonts.css");
assert.ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(homeCopy),"preview copy must not request a third-party font");
await fs.writeFile(path.join(root,"index.html"),homeCopy);
if(publish){
 // Stage everything and refuse partial snapshots before touching published paths.
 assert.equal(partial,0,"Incomplete days: preserving previous published pages");
 assert.equal(skipped,0,"Missing stable fixture identities: refusing publication");
 for(const [route] of [...pages,...legacyPages,...teamPages]){
   const relative=path.join(route.slice(1),"index.html");
   const target=path.resolve(relative);
   assert.ok(target.startsWith(path.resolve("scores")+path.sep)||target.startsWith(path.resolve("matches")+path.sep)||target.startsWith(path.resolve("team")+path.sep),"unexpected publish path");
   await fs.mkdir(path.dirname(target),{recursive:true});
   await fs.copyFile(path.join(root,relative),target);
 }
 // Previously published pages are retained so old links do not become 404s.
 // The sitemap lists the current verified window only.
 await fs.copyFile(path.join(root,"sitemap.xml"),"sitemap.xml");
 await fs.copyFile(path.join(root,"team-index.json"),"team-index.json");
}
console.log("SEO_PREVIEW_PASS",JSON.stringify({days:days.length,matches:count,pages:pages.size,sitemapUrls:pages.size+2,partialDays:partial,skippedWithoutId:skipped,duplicateIds:duplicates,legacyAliases:legacyPages.size,teams:teamPages.size,publish,output:root}));
