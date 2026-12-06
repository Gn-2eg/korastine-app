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
header{position:sticky;top:0;z-index:10;display:flex;align-items:center;gap:12px;margin:0 calc(50% - 50vw) 22px;padding:10px 16px;background:rgba(6,11,16,.9);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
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
function render(route,title,desc,body,extraHead,adSlot){assert.ok(!pages.has(route),"duplicate URL "+route);pages.set(route,'<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+metaTags("generated")+'<script src="'+THEME_BOOT_SRC+'"></script><title>'+esc(title)+' | كورهسطين</title><meta name="description" content="'+esc(desc)+'"><link rel="canonical" href="'+origin+route+'">'+(extraHead||"")+'<style>'+style+'</style></head><body><main><header><a href="/"><img src="/assets-crest-logo.png" alt="" width="176" height="119" decoding="async">كورهسطين KORASTINE</a></header><h1><bdi>'+esc(title)+'</bdi></h1>'+body+(adSlot?'<div class="ks-ad-slot" data-ks-ad-slot="match" hidden></div>':'')+'<footer><p><a href="/">فتح تطبيق كورهسطين للنتائج المباشرة</a></p><small>هذه صفحة من بيانات المباريات المحفوظة، وليست بثًا لحظيًا. قد تتغير المواعيد أو النتائج. آخر إنشاء للصفحة: '+esc(builtAt)+' بتوقيت القاهرة.</small></footer></main>'+(adSlot?'<script src="/ads-config.js?v=1" defer></'+'script><script src="/ks-ads.js?v=1" defer></'+'script>':'')+'</body></html>');}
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
for(const [route,html] of pages){
 for(const m of html.matchAll(/href="(\/[^"]*)"/g)) assert.ok(m[1]==="/"||pages.has(m[1]),"broken internal link "+m[1]);
 assert.ok(html.includes('<link rel="canonical" href="'+origin+route+'">'));
 const scriptFree=html.replace(/<script type="application\/ld\+json">.*?<\/script>/gs,"").replace(/<script src="\/(ads-config|ks-ads)\.js\?v=1" defer><\/script>/g,"").replace('<script src="'+THEME_BOOT_SRC+'"></script>',"");
 assert.ok(!/<script\b/i.test(scriptFree),"unexpected script");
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
 for(const [route] of [...pages,...legacyPages]){
   const relative=path.join(route.slice(1),"index.html");
   const target=path.resolve(relative);
   assert.ok(target.startsWith(path.resolve("scores")+path.sep)||target.startsWith(path.resolve("matches")+path.sep));
   await fs.mkdir(path.dirname(target),{recursive:true});
   await fs.copyFile(path.join(root,relative),target);
 }
 // Previously published pages are retained so old links do not become 404s.
 // The sitemap lists the current verified window only.
 await fs.copyFile(path.join(root,"sitemap.xml"),"sitemap.xml");
}
console.log("SEO_PREVIEW_PASS",JSON.stringify({days:days.length,matches:count,pages:pages.size,sitemapUrls:pages.size+2,partialDays:partial,skippedWithoutId:skipped,duplicateIds:duplicates,legacyAliases:legacyPages.size,publish,output:root}));
