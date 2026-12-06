import fs from "node:fs/promises";
import crypto from "node:crypto";
import {articleQuality} from "./editorial-quality.mjs";
const now=Date.now(),day=86400000,schema="korastine.news.v1";
const sources=[
 {name:"FilGoal",url:"https://www.filgoal.com/articles/",path:/^\/articles\/\d+(?:\/[^/]+)?\/?$/},
 {name:"Yallakora",url:"https://www.yallakora.com/",path:/^\/(?:[^/]+\/\d+\/)?news\/\d+\/[^/]+\/?$/},
 {name:"Chelsea FC",url:"https://www.chelseafc.com/en",path:/^\/en\/news\/article\/match-report-[a-z0-9-]+\/?$/},
 {name:"FC Barcelona",url:"https://www.fcbarcelona.com/en/football/first-team/news",path:/^\/en\/(?:football\/first-team\/)?news\/\d+\/[^/]+\/?$/},
 {name:"Sky Sports",url:"https://www.skysports.com/football",path:/^\/football\/news\/\d+\/\d+\/[^/]+\/?$/},
 {name:"BBC Sport",url:"https://feeds.bbci.co.uk/sport/football/rss.xml",origin:"https://www.bbc.co.uk",rss:true,path:/^\/sport\/football\/(?:articles\/[a-z0-9]+|\d+)\/?$/},
 {name:"ESPN",url:"https://www.espn.com/espn/rss/soccer/news",rss:true,path:/^\/soccer\/(?:story\/_\/id\/\d+\/[^/]+|report\/_\/gameId\/\d+)\/?$/}

];
const clean=x=>String(x??"").replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim();
const norm=x=>clean(x).normalize("NFKD").replace(/\p{M}/gu,"").replace(/[أإآ]/g,"ا").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const teamNames=[
 ["تشيلسي","Chelsea"],["ليفربول","Liverpool"],["أرسنال","Arsenal"],["مانشستر يونايتد","Manchester United","Man Utd"],["مانشستر سيتي","Manchester City","Man City"],["توتنهام","Tottenham Hotspur","Tottenham"],["فولهام","Fulham"],["نيوكاسل","Newcastle United","Newcastle"],["برشلونة","Barcelona","FC Barcelona","Barça"],["ريال مدريد","Real Madrid"],["إنتر","Internazionale","Inter Milan","Inter"],["يوفنتوس","Juventus"],["روما","AS Roma","Roma"],["فالنسيا","Valencia"],["بايرن ميونخ","Bayern Munich","Bayern München"],["شتوتغارت","VfB Stuttgart"],["باريس سان جيرمان","Paris Saint-Germain","PSG"],["الزمالك","Zamalek"],["مولودية الجزائر","MC Alger"],["بورنموث","AFC Bournemouth","Bournemouth"],["هال سيتي","Hull City","Hull"],["ليدز يونايتد","Leeds United","Leeds"],["إيبسويتش تاون","Ipswich Town","Ipswich"],["أستون فيلا","Aston Villa"],["كريستال بالاس","Crystal Palace","Palace"],["كوفنتري سيتي","Coventry City","Coventry"],["نوتنغهام فورست","Nottingham Forest"],["برايتون","Brighton & Hove Albion","Brighton"],["برينتفورد","Brentford"],["سيلتا فيغو","Celta Vigo","Celta de Vigo","Celta","سيلتا فيجو"],["راسينغ سانتاندير","Racing Santander"],["ديبورتيفو لاكورونيا","Deportivo","Deportivo La Coruña"],["رايو فايكانو","Rayo Vallecano"],["ليفانتي","Levante"],["فياريال","Villarreal"],["ريال سوسيداد","Real Sociedad"],["مونزا","Monza"],["كومو","Como"],["فروسينوني","Frosinone"],["نابولي","Napoli"],["ليتشي","Lecce"],["أورلاندو بايرتس","Orlando Pirates"],["نهضة بركان","RSB Berkane"],["الإفريقي","Club Africain"],["يانج أفريكانز","Young Africans"],["المغرب الفاسي","Maghreb As De Fès","MAS Fès"],["الهلال السوداني","Al Hilal Omdurman"]
];
const comps={"eng.1":"الدوري الإنجليزي الممتاز","esp.1":"الدوري الإسباني","ita.1":"الدوري الإيطالي","ger.1":"الدوري الألماني","fra.1":"الدوري الفرنسي","caf.champions":"دوري أبطال أفريقيا","uefa.champions":"دوري أبطال أوروبا"};
function names(t){const matches=teamNames.filter(k=>k.slice(1).some(n=>norm(n)===norm(t.displayName)));const k=matches.length===1?matches[0]:null;return k?{id:String(t.id),name:k[0],name_en:t.displayName,aliases:[...k,t.displayName]}:null}
function has(h,aliases){const n=" "+norm(h)+" ";return aliases.some(x=>n.includes(" "+norm(x)+" "))}
function canonical(src,link){try{const u=new URL(link,src.url);if(u.origin!==(src.origin||new URL(src.url).origin)||u.username||u.password||!src.path.test(decodeURIComponent(u.pathname)))return null;u.search="";u.hash="";return u.href}catch{return null}}
function sameArticle(src,declared,requested){
 if(typeof declared!=="string")return false;
 if(canonical(src,declared)===requested)return true;
 // FilGoal's canonical metadata can omit the slug or use the non-www hostname.
 if(src.name!=="FilGoal")return false;
 try{const a=new URL(declared,requested),b=new URL(requested);
 const id=x=>/^\/articles\/(\d+)(?:\/[^/]+)?\/?$/.exec(decodeURIComponent(x.pathname))?.[1];
 return ["https:","http:"].includes(a.protocol)&&["filgoal.com","www.filgoal.com"].includes(a.hostname)&&!a.username&&!a.password&&!!id(a)&&id(a)===id(b);
 }catch{return false}
}
const blocked=new Set();
async function get(src,url,feed=false){if(blocked.has(src.name))throw Error("source stopped");const r=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(10000),headers:{"User-Agent":"KORASTINE public news discovery/1.0"}});if([401,403,429].includes(r.status))blocked.add(src.name);if(!r.ok||!(feed?/xml|rss|text\/plain|text\/html/i.test(r.headers.get("content-type")||""):r.headers.get("content-type")?.includes("text/html")))throw Error("HTTP "+r.status);const b=await r.text();if(Buffer.byteLength(b)>6e6)throw Error("oversized page");return b}
function structured(html){const out=[];const walk=x=>{if(Array.isArray(x)){x.forEach(walk);return}if(!x||typeof x!=="object")return;if([x["@type"]].flat().some(t=>["NewsArticle","Article","ReportageNewsArticle"].includes(t)))out.push(x);if(x["@graph"])walk(x["@graph"])};for(const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi))try{walk(JSON.parse(m[1]))}catch{}return out}
function metaArticle(html){
 const meta={};
 for(const m of html.matchAll(/<meta\b[^>]*>/gi)){
  const a=Object.fromEntries([...m[0].matchAll(/([\w:-]+)\s*=\s*(["'])([\s\S]*?)\2/g)].map(x=>[x[1].toLowerCase(),clean(x[3])]));
  const key=a.property||a.name||a.itemprop;if(key&&a.content)meta[key.toLowerCase()]=a.content;
 }
 const date=meta["article:published_time"]||meta["datepublished"]||meta["og:published_time"]||meta["pubdate"];
 const timestamp=/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(date||"")?date:null;
 const title=meta["og:title"]||meta["headline"];
 if(!timestamp||!title)return null;
 return {headline:title,datePublished:timestamp,description:meta["og:description"]||meta["description"]||"",url:meta["og:url"]};
}
const fixtures=[];
for(let i=0;i<3;i++){const d=new Date(now-i*day).toISOString().slice(0,10).replaceAll("-","");try{const j=JSON.parse(await fs.readFile("scoreboards/"+d+".json","utf8"));for(const [comp,b] of Object.entries(j.boards||{})){if(!comps[comp])continue;for(const e of b.events||[]){const t=e.status?.type,c=e.competitions?.[0],h=c?.competitors?.find(x=>x.homeAway==="home"),a=c?.competitors?.find(x=>x.homeAway==="away");if(t?.completed!==true||t.name!=="STATUS_FULL_TIME"||e.ksRetained||!h||!a||!/^\d+$/.test(String(h.score))||!/^\d+$/.test(String(a.score)))continue;const home=names(h.team),away=names(a.team);if(!home||!away)continue;fixtures.push({id:String(e.id),comp,date:Date.parse(e.date),home,away,hs:Number(h.score),as:Number(a.score),venue:c.venue?.fullName})}}}catch{}}
const first=JSON.parse(await fs.readFile("news/feed/page-1.json","utf8")),items=[];
for(let i=1;i<=first.total_pages;i++)items.push(...JSON.parse(await fs.readFile("news/feed/page-"+i+".json","utf8")).items);
const known=new Set(items.map(x=>x.source?.url?.replace(/\/$/,""))),events=new Set(items.map(x=>x.event_key).filter(Boolean));
function alreadyCovered(f){return events.has(f.comp+":"+f.id)||items.some(x=>Math.abs(Date.parse(x.published_at)-f.date)<day&&has(x.headline,f.home.aliases)&&has(x.headline,f.away.aliases))}
let added=0;const result=[];
for(const src of sources){const report={source:src.name,links:0,checked:0,published:0,errors:[]};result.push(report);
 try{
  const html=await get(src,src.url,src.rss);
  const feedLinks=src.rss?[...html.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map(x=>({link:clean(x[1].match(/<link>([\s\S]*?)<\/link>/i)?.[1]?.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1")),title:clean(x[1].match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1"))})):[...html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map(x=>({link:x[1],title:clean(x[2])}));
  const labels=new Map();
  for(const l of feedLinks){const u=canonical(src,l.link.replaceAll("&amp;","&"));if(u&&!known.has(u.replace(/\/$/,"")))labels.set(u,(labels.get(u)||"")+" "+l.title);}
  const links=[...labels.keys()];
  report.links=links.length;
  // Only visit links that name both sides and a match report/result, to avoid spending a source's budget on irrelevant pages.
  const candidates=links.filter(u=>{const s=decodeURIComponent(u)+" "+labels.get(u);return /match-report|فوز|يهزم|يفوز|تعادل|نتيجة|انتهت|ينتصر|يتغلب|wins|beats|beat|draw|defeat|\d\)?\s*[-–:]\s*\(?\d/i.test(s)&&fixtures.some(f=>!alreadyCovered(f)&&has(s,f.home.aliases)&&has(s,f.away.aliases))}).slice(0,4);
  for(const u of candidates){if(blocked.has(src.name)||added>=5)break;await new Promise(r=>setTimeout(r,1200));report.checked++;
   try{
    const html=await get(src,u);const a=structured(html).find(x=>x.headline&&x.datePublished)||metaArticle(html);if(!a){report.errors.push("missing exact publication date or title");continue;}
    if(a.url&&!sameArticle(src,a.url,u)){report.errors.push("article canonical URL differs");continue;}
    if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(a.datePublished))continue;
    const published=Date.parse(a.datePublished),h=clean(a.headline),evidence=clean([a.headline,a.description].join(" "));
    if(!Number.isFinite(published)||published>now||published<now-2*day||/preview|prediction|live updates|توقع|موعد|قبل المباراة|انتقال|صفقة/i.test(h))continue;
    const f=fixtures.filter(f=>!alreadyCovered(f)&&published>=f.date+60*60000&&published-f.date<day&&has(h,f.home.aliases)&&has(h,f.away.aliases)&&new RegExp("(?:^|[^0-9])"+f.hs+"\\s*\\)?\\s*[-–:]\\s*\\(?\\s*"+f.as+"(?:[^0-9]|$)").test(evidence));
    if(f.length!==1){report.errors.push("unmatched report: "+h.slice(0,100));continue;}
    const m=f[0],home=m.home.name,away=m.away.name,score=m.hs+"-"+m.as,comp=comps[m.comp],winner=m.hs===m.as?null:m.hs>m.as?home:away,loser=m.hs>m.as?away:home;
    const headline=winner?winner+" يتغلب على "+loser+" في "+comp:home+" يتعادل مع "+away+" في "+comp;
    const summary="انتهت مواجهة "+home+" و"+away+" بنتيجة "+score+" في "+comp+".";
    const date=new Date(m.date).toLocaleDateString("ar-EG",{timeZone:"Africa/Cairo",day:"numeric",month:"long",year:"numeric"});
    const paragraph1="أقيمت مواجهة "+home+" و"+away+" يوم "+date+" ضمن منافسات "+comp+"، وانتهت بنتيجة "+score+" لصالح "+(winner||"لا أحد من الفريقين")+".";
    const paragraph2=winner?"حسم "+winner+" اللقاء بفارق "+Math.abs(m.hs-m.as)+" من الأهداف. وسجل "+home+" "+m.hs+" هدفًا مقابل "+m.as+" لفريق "+away+".":"تقاسم الفريقان نتيجة التعادل بعدما سجل كل منهما "+m.hs+" من الأهداف. ولم يتمكن أي منهما من حسم المواجهة لصالحه.";
    // Require independent match evidence beyond a headline alone: only full-time scoreboard facts, no invented narrative.
    if(!m.venue||typeof m.venue!=="string")continue;
    const body=[{type:"paragraph",text:paragraph1.replace("لصالح لا أحد من الفريقين","بالتعادل")},{type:"paragraph",text:paragraph2+" وأقيم اللقاء على ملعب "+m.venue+"."}];
    const id="match-news-"+crypto.createHash("sha256").update(m.comp+":"+m.id).digest("hex").slice(0,20);
    const item={schema,id,kind:"news",headline,summary,category:comp,competition:{id:m.comp,name:comp},teams:[m.home,m.away].map(({aliases,...x})=>x),source:{name:src.name,url:u},published_at:new Date(published).toISOString(),is_breaking:false,image:null,event_key:m.comp+":"+m.id};
    const article={...item,body};if(!articleQuality(article))continue;
    await fs.writeFile("news/articles/"+id+".json",JSON.stringify(article,null,2)+"\n");items.push(item);known.add(u.replace(/\/$/,""));events.add(item.event_key);added++;report.published++;
   }catch(e){report.errors.push(String(e.message).slice(0,120))}
  }
 }catch(e){report.errors.push(String(e.message).slice(0,120))}
}
if(added){items.sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at));const kept=items.slice(0,100),total=Math.ceil(kept.length/20);for(let p=1;p<=total;p++)await fs.writeFile("news/feed/page-"+p+".json",JSON.stringify({schema,generated_at:new Date(now).toISOString(),page:p,page_size:20,total_pages:total,items:kept.slice((p-1)*20,p*20)},null,2)+"\n")}
console.log("EDITORIAL_DISCOVERY",JSON.stringify({fixtures:fixtures.length,added,sources:result}));
