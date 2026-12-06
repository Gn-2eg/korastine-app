import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import {transferFromArticle,isTransferTopic,transferCopy,officialConfirmation,officialLinkAllowed} from "./transfer-classification.mjs";
const origin="https://www.winwin.com",schema="korastine.news.v1",now=Date.now(),maxAge=7*86400000;
const allowed=(x)=>{try{const u=new URL(x,origin),p=decodeURIComponent(u.pathname);if(u.origin!==origin||u.username||u.password||!/^\/(?:كرة-قدم\/)?الأخبار\/[^/]+\/?$/.test(p))return null;u.search="";u.hash="";u.pathname=p.replace(/\/$/,"");return u.href}catch{return null}};
const identity=x=>{const a=allowed(x);return a?decodeURIComponent(new URL(a).pathname).replace(/^\/كرة-قدم\//,"/"):null};
function clean(x){return String(x??"").replace(/&quot;|&#34;/g,'"').replace(/&apos;|&#39;/g,"'").replace(/&amp;/g,"&").replace(/&nbsp;|&#160;/g," ").replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g," ").replace(/\s+/g," ").trim()}
function plain(s,max){return typeof s==="string"&&s.length>0&&s.length<=max&&!/[<>]/.test(s)}
function meta(html){const out={};for(const m of html.matchAll(/<meta\b[^>]*>/gi)){const a=Object.fromEntries([...m[0].matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/g)].map(x=>[x[1].toLowerCase(),x[3]]));const k=a.property||a.name||a.itemprop;if(k&&a.content&&!out[k])out[k]=clean(a.content)}return out}
function structured(html){const list=[];function walk(x){if(Array.isArray(x)){x.forEach(walk);return}if(!x||typeof x!=="object")return;if([x["@type"]].flat().some(t=>["NewsArticle","Article","ReportageNewsArticle"].includes(t)))list.push(x);if(x["@graph"])walk(x["@graph"])}for(const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{walk(JSON.parse(m[1]))}catch{}}return list}
let stopped=false;
async function read(url,home=false){if(stopped)throw Error("Source refused access");if(!home&&!allowed(url))throw Error("Unexpected URL");let current=url;for(let i=0;i<3;i++){const r=await fetch(current,{redirect:"manual",signal:AbortSignal.timeout(12000)});if([401,403,429].includes(r.status)){stopped=true;throw Error("Source refused access")};if([301,302,303,307,308].includes(r.status)){const next=new URL(r.headers.get("location")||"",current).href;if(!allowed(next)||identity(next)!==identity(url))throw Error("Unrelated redirect");current=next;continue}assert.ok(r.ok&&r.headers.get("content-type")?.includes("text/html"));const html=await r.text();assert.ok(Buffer.byteLength(html)<=8_000_000);return {html,url:current}}throw Error("Redirect limit")}
const teamList=[["363","تشيلسي","Chelsea"],["364","ليفربول","Liverpool"],["86","ريال مدريد","Real Madrid"],["83","برشلونة","Barcelona"],["132","بايرن ميونخ","Bayern Munich"],["134","شتوتغارت","VfB Stuttgart"],["zamalek","الزمالك","Zamalek"]];
async function parseArticle(html,url){const m=meta(html),rows=structured(html),a=rows.find(x=>x.datePublished&&x.headline)||{};let headline=clean(a.headline||m["og:title"]).replace(/\s*[|–-]\s*winwin\s*$/i,"").trim();
 if(!plain(headline,200)||headline.length<8||headline.split(/\s+/).length>25||!/[\u0600-\u06ff]/.test(headline))return null;
 const section=[a.articleSection,m["article:section"],m["og:description"]].flat().filter(x=>typeof x==="string").join(" ");

 const description=clean(a.description||m["og:description"]||"");
 // Only the article's own structured body or first article paragraphs, never the whole page.
 const ownBody=typeof a.articleBody==="string"?clean(a.articleBody).slice(0,1200):"";
 const articleRegion=html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1]||"";
 const firstParagraphs=[...articleRegion.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].slice(0,3).map(x=>clean(x[1].replace(/<[^>]*>/g," "))).join(" ").slice(0,1000);
 const transferEvidence=[description,ownBody||firstParagraphs].filter(Boolean).join(" ");
 const transfer=transferFromArticle(headline,transferEvidence,a);
 if(isTransferTopic(headline)&&!transfer){console.log("TRANSFER_REVIEW_REQUIRED",headline.slice(0,130));return null;}
 if(!transfer)return null; // Ordinary news is published only by the editorial quality pipeline.
 if(!transfer&&!decodeURIComponent(new URL(url).pathname).startsWith("/كرة-قدم/")&&!/كرة القدم|الدوري|دوري أبطال|كأس العالم|كرة قدم/.test(section+" "+headline))return null;
 if(m["og:url"]&&identity(m["og:url"])!==identity(url))return null;
 const times=[a.datePublished,m["article:published_time"],m["datePublished"]].filter(s=>typeof s==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)$/.test(s)).map(Date.parse);
 if(!times.length||times.some(x=>!Number.isFinite(x)||x>now||x<now-maxAge)||Math.max(...times)-Math.min(...times)>60000)return null;
 const published_at=new Date(times[0]).toISOString(),teams=teamList.filter(t=>headline.includes(t[1])).slice(0,4).map(([id,name,name_en])=>({id,name,name_en}));
 const id="ww-"+crypto.createHash("sha256").update(identity(url)).digest("hex").slice(0,24);
 let officialURL=null;
 if(transfer&&transfer.to_team){
  const links=[...new Set([...html.matchAll(/href\s*=\s*["'](https:\/\/[^"']+)["']/gi)].map(x=>x[1].replaceAll("&amp;","&")).filter(x=>officialLinkAllowed(transfer,x)))].slice(0,1);
  for(const link of links){try{const rr=await fetch(link,{redirect:"error",signal:AbortSignal.timeout(10000)});if(!rr.ok||!rr.headers.get("content-type")?.includes("text/html"))continue;const hh=await rr.text();if(Buffer.byteLength(hh)>5000000)continue;const evidence=structured(hh).find(x=>officialConfirmation(transfer,link,x,now));if(evidence){transfer.status="official";officialURL=link;transfer.confirmation_url=link}}catch{}}
 }
 const copy=transfer?(transfer.status==="official"?{headline:"إتمام انتقال "+transfer.player.name+" إلى "+transfer.to_team.name,summary:"أعلن النادي إتمام انتقال اللاعب.",body:[{type:"paragraph",text:"أعلن "+transfer.to_team.name+" رسميًا إتمام انتقال "+transfer.player.name+"."}]}:transferCopy(transfer,headline)):null;
 return {id,kind:transfer?"transfer":"news",headline:copy?.headline||headline,summary:copy?.summary||"متابعة لأحدث مستجدات كرة القدم.",competition:null,teams,source:{name:officialURL?transfer.to_team.name:"winwin",url:officialURL||decodeURIComponent(url)},...(officialURL?{discovered_url:decodeURIComponent(url)}:{}),published_at,is_breaking:false,image:null,...(transfer?{transfer,_body:copy.body}:{})};
}
const previous=JSON.parse(await fs.readFile("news/feed/page-1.json","utf8"));
assert.equal(previous.schema,schema);assert.ok(Number.isInteger(previous.total_pages)&&previous.total_pages>=1&&previous.total_pages<=5);
const rejectedHistorical=new Set(["ww-3e2a6b154804149be2f63442","ww-066a9306cb5ae41ea36bdaff"]);
const items=[],ids=new Set(),urls=new Set(),headlines=new Set();let removed=0;
for(let page=1;page<=previous.total_pages;page++){const data=page===1?previous:JSON.parse(await fs.readFile("news/feed/page-"+page+".json","utf8"));assert.equal(data.schema,schema);for(const it of data.items){if(rejectedHistorical.has(it.id)){removed++;continue;}assert.match(it.id,/^[a-zA-Z0-9_-]{4,64}$/);assert.ok(!ids.has(it.id));const key=identity(it.discovered_url||it.source?.url);if(key)urls.add(key);ids.add(it.id);headlines.add(clean(it.headline));items.push(it)}}
let home;try{home=await read(origin+"/",true)}catch(e){console.log("TRANSFER_SOURCE_UNAVAILABLE",e.message);process.exit(0)}
const knownRecent=[
 "https://www.winwin.com/الأخبار/ريال-مدريد-يحسم-موقفه-من-مغادرة-إندريك-في-الميركاتو-الشتوي",
 "https://www.winwin.com/الأخبار/برشلونة-يرفض-رحيل-لاعبه-إلى-باريس-سان-جيرمان",
 "https://www.winwin.com/الأخبار/شياخة-ومرموش-شراكة-جزائرية-مصرية-محتملة-في-البريميرليغ"
];
const rawLinks=[...new Set([...home.html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map(x=>allowed(x[1].replaceAll("&amp;","&"))).filter(Boolean))].filter(x=>!urls.has(identity(x)));
const transferLinks=rawLinks.filter(x=>isTransferTopic(decodeURIComponent(x).replaceAll("-"," ")));
const links=[...new Set([...knownRecent.map(allowed).filter(Boolean),...transferLinks.slice(0,8),...rawLinks.slice(0,10)])].filter(x=>!urls.has(identity(x))).slice(0,14);
let added=0,transfers=0;
const articles={};
for(const url of links){if(stopped||added>=6)break;await new Promise(r=>setTimeout(r,1500));try{const r=await read(url),it=await parseArticle(r.html,r.url);if(!it||ids.has(it.id)||urls.has(identity(it.discovered_url||it.source.url))||headlines.has(it.headline))continue;
 const { _body, ...item }=it;ids.add(item.id);urls.add(identity(item.discovered_url||item.source.url));headlines.add(item.headline);items.push(item);articles[item.id]={schema,...item,body:_body||[{type:"paragraph",text:"متابعة لأحدث مستجدات كرة القدم."}]};added++;if(item.kind==="transfer")transfers++;
 }catch(e){console.log("AUTO_NEWS_SKIP",e.message.slice(0,120))}}
if(stopped){console.log("TRANSFER_SOURCE_REFUSED: preserve published feed");process.exit(0)}
items.sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at)||a.id.localeCompare(b.id));
const kept=items.slice(0,100);const total_pages=Math.ceil(kept.length/20);assert.ok(total_pages>=1);
for(const [id,a] of Object.entries(articles)){if(!kept.some(x=>x.id===id))continue;await fs.writeFile("news/articles/"+id+".json",JSON.stringify(a,null,2)+"\n")}
if(added||removed){for(let p=1;p<=total_pages;p++){const data={schema,generated_at:new Date(now).toISOString(),page:p,page_size:20,total_pages,items:kept.slice((p-1)*20,p*20)};const s=JSON.stringify(data,null,2)+"\n";assert.ok(Buffer.byteLength(s)<=200000);await fs.writeFile("news/feed/page-"+p+".json",s)}}
console.log("AUTO_NEWS_RESULT",JSON.stringify({previous:ids.size-added,added,transfers,removed,total:kept.length,discovered:links.length,sourceRefused:stopped}));
