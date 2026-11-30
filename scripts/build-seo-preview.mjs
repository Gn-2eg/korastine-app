import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
process.env.TZ="Africa/Cairo";
const origin="https://korastine.de5.net";
const root=path.resolve("seo-preview");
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
const slug=m=>{const norm=v=>String(v).normalize("NFKC").toLowerCase().replace(/\s+/g," ").trim();return createHash("sha256").update(JSON.stringify([m.comp,norm(m.home),norm(m.away),m.date])).digest("hex").slice(0,24)};
const style="body{font-family:system-ui,sans-serif;background:#0a1118;color:#e9f1f6;margin:0;line-height:1.8}main{max-width:760px;margin:auto;padding:24px}a{color:#79e2b2}article{border:1px solid #34454f;border-radius:12px;padding:14px;margin:12px 0}small{color:#b8c8d3}h1{line-height:1.5}nav{display:flex;gap:16px;flex-wrap:wrap}bdi{unicode-bidi:isolate}";
const pages=new Map();
function render(route,title,desc,body){assert.ok(!pages.has(route),"duplicate URL "+route);pages.set(route,'<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+' | كورهسطين</title><meta name="description" content="'+esc(desc)+'"><link rel="canonical" href="'+origin+route+'"><style>'+style+'</style></head><body><main><header><a href="/">كورهسطين KORASTINE</a></header><h1>'+esc(title)+'</h1>'+body+'<footer><p><a href="/">فتح تطبيق كورهسطين للنتائج المباشرة</a></p><small>هذه صفحة من بيانات المباريات المحفوظة، وليست بثًا لحظيًا. قد تتغير المواعيد أو النتائج.</small></footer></main></body></html>');}
const today=new Date();today.setHours(12,0,0,0);
const days=[];
let count=0,partial=0;
for(let offset=-7;offset<=7;offset++){
 const d=new Date(today);d.setDate(d.getDate()+offset);
 const key=dateKey(d);assert.match(key,/^\d{4}-\d{2}-\d{2}$/);
 const data=await L.loadDay(d,false);
 if(data.errors)partial++;
 const seen=new Set(),rows=[];
 for(const m of data.matches){
   if(!Number.isFinite(m.date)||dateKey(new Date(m.date))!==key||!m.home||!m.away||!m.comp||!known.has(m.status))continue;
   const id=slug(m);if(seen.has(id))continue;seen.add(id);
   const route="/matches/"+key+"/"+id+"/";
   const name=m.home+" ضد "+m.away;
   const details=compName(m.comp)+" — "+dayLabel(new Date(m.date));
   const score=result(m);
   const timing=m.status==="timeTbd"||m.status==="conditional"?"لم يُؤكد الموعد":timeLabel(new Date(m.date))+" بتوقيت القاهرة";
   const summary='<article><p><bdi>'+esc(m.home)+'</bdi> — <bdi>'+esc(m.away)+'</bdi></p><p>'+esc(details)+'</p><p>'+esc(timing)+'</p><p>'+esc(state(m))+(score?' · <bdi>'+esc(score)+'</bdi>':'')+'</p>'+(m.venue?'<p>الملعب: '+esc(m.venue)+'</p>':'')+'</article>';
   render(route,name+" – "+key,details+"؛ "+state(m)+(score?"، النتيجة "+score:"، "+timing),'<nav><a href="/scores/'+key+'/">كل مباريات هذا اليوم</a></nav>'+summary);
   rows.push('<article><a href="'+route+'"><bdi>'+esc(name)+'</bdi></a><p>'+esc(compName(m.comp))+' · '+esc(timing)+' · '+esc(state(m))+(score?' · <bdi>'+esc(score)+'</bdi>':'')+'</p></article>');
   count++;
 }
 if(!rows.length)continue;
 const route="/scores/"+key+"/";
 const title="نتائج ومواعيد مباريات "+dayLabel(d);
 render(route,title,title+" بتوقيت القاهرة، مع تفاصيل المباريات والنتائج المسجلة.",'<nav><a href="/scores/">جدول المباريات حسب التاريخ</a></nav>'+(data.errors?'<p>بعض البطولات غير متاحة في هذه النسخة من البيانات.</p>':'')+rows.join(""));
 days.push({route,label:dayLabel(d),key,count:rows.length});
}
assert.ok(count>0&&days.length>0,"No matches: refusing to produce empty sitemap");
render("/scores/","جدول نتائج ومواعيد مباريات كرة القدم","تصفح نتائج ومواعيد كرة القدم حسب التاريخ بتوقيت القاهرة.",days.map(d=>'<p><a href="'+d.route+'">'+esc(d.label)+'</a> ('+d.count+' مباراة)</p>').join(""));
for(const [route,html] of pages){
 for(const m of html.matchAll(/href="(\/[^"]*)"/g)) assert.ok(m[1]==="/"||pages.has(m[1]),"broken internal link "+m[1]);
 assert.ok(html.includes('<link rel="canonical" href="'+origin+route+'">'));
 assert.ok(!/<script\b/i.test(html),"unexpected script");
 const dest=path.join(root,route.slice(1),"index.html");
 await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,html);
}
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+["/",...pages.keys()].map(r=>"<url><loc>"+esc(origin+r)+"</loc></url>").join("\n")+"\n</urlset>\n";
await fs.writeFile(path.join(root,"sitemap.xml"),sitemap);
console.log("SEO_PREVIEW_PASS",JSON.stringify({days:days.length,matches:count,pages:pages.size,sitemapUrls:pages.size+1,partialDays:partial,output:root}));
