import fs from "node:fs/promises";
import assert from "node:assert/strict";
const origin="https://www.winwin.com",now=Date.now();
const decode=s=>String(s).replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">");
const clean=s=>decode(String(s||"")).replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
function canonical(raw){
 try{const u=new URL(decode(raw),origin);if(u.origin!==origin||u.username||u.password)return null;
  const p=decodeURIComponent(u.pathname).replace(/^\/كرة-قدم\//,"/").replace(/\/$/,"");
  if(!/^\/الأخبار\/[^/]+$/.test(p))return null;
  return new URL(p,origin).href;
 }catch{return null}
}
function metadata(html){
 const nodes=[];function walk(x){if(Array.isArray(x)){x.forEach(walk);return}if(!x||typeof x!=="object")return;nodes.push(x);if(x["@graph"])walk(x["@graph"]);}
 for(const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi))try{walk(JSON.parse(m[1]))}catch{}
 const tags={};for(const m of html.matchAll(/<meta\b[^>]*>/gi)){const a=Object.fromEntries([...m[0].matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(x=>[x[1].toLowerCase(),decode(x[2])]));if(a.content)tags[a.property||a.name||a.itemprop]=a.content;}
 const articles=nodes.filter(n=>[n["@type"]].flat().some(t=>/^(?:NewsArticle|Article|ReportageNewsArticle|BlogPosting)$/.test(t)));
 const dates=[...articles.map(x=>x.datePublished),tags["article:published_time"]].filter(s=>typeof s==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)$/.test(s)).map(Date.parse).filter(x=>Number.isFinite(x)&&x<=now&&x>=now-7*86400000);
 if(!dates.length||Math.max(...dates)-Math.min(...dates)>60000)return null;
 const headline=clean(articles[0]?.headline||tags["og:title"]);if(headline.length<8||headline.length>200)return null;
 const raw=[...articles.flatMap(a=>[a.image].flat()),...nodes.filter(x=>x["@type"]==="ImageObject")].filter(x=>x&&typeof x==="object");
 const images=raw.map(x=>({url:x.contentUrl||x.url,credit:clean(x.creditText||x.copyrightNotice||x.creator?.name)})).filter(x=>typeof x.url==="string"&&x.url.startsWith("https://"));
 const og=tags["og:image"];
 if(og&&/^https:\/\//.test(og)&&!images.some(x=>x.url===og))images.push({url:og,credit:""});
 return {headline,published_at:new Date(dates[0]).toISOString(),images:images.slice(0,3)};
}
let halted=false;
async function read(url){
 const r=await fetch(url,{redirect:"follow",signal:AbortSignal.timeout(15000)});
 if([401,403,429].includes(r.status)){halted=true;throw Error("Source refused access")}
 assert.ok(r.ok&&new URL(r.url).origin===origin&&r.headers.get("content-type")?.includes("text/html"));
 const s=await r.text();assert.ok(Buffer.byteLength(s)<8*1024*1024);return {s,url:r.url}
}
const feed=JSON.parse(await fs.readFile("news/feed/page-1.json","utf8"));
const known=new Set(feed.items.map(x=>canonical(x.source.url)).filter(Boolean));
const listing=await read(origin+"/news/homepage"),links=new Map();
for(const m of listing.s.matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+)["']/gi)){const id=canonical(m[1]);if(id&&!links.has(id))links.set(id,new URL(decode(m[1]),origin).href);}
const fresh=[...links].filter(([key])=>!known.has(key)).slice(0,6);
const candidates=[];
for(const [key,url] of fresh){
 try{const a=await read(url);if(canonical(a.url)!==key)throw Error("Article identity mismatch");const m=metadata(a.s);if(m)candidates.push({source:{name:"winwin",url:a.url},headline:m.headline,published_at:m.published_at});}catch(e){console.log("DISCOVERY_SKIP",e.message);if(halted)break}
 await new Promise(r=>setTimeout(r,1200));
}
const audit=[];
for(const item of feed.items){if(halted)break;try{const a=await read(item.source.url);if(canonical(a.url)!==canonical(item.source.url))throw Error("Article identity mismatch");const m=metadata(a.s);audit.push({id:item.id,verified:!!m,images:m?.images.map(x=>({host:new URL(x.url).hostname,credit:x.credit||null}))||[]});}catch(e){audit.push({id:item.id,error:e.message});if(halted)break}
 await new Promise(r=>setTimeout(r,1200));}
assert.ok(links.size>0,"No discoverable article links");
assert.ok(!halted,"Source refused access; stopped");
console.log("NEWS_DISCOVERY_AUDIT",JSON.stringify({listingLinks:links.size,newCandidates:candidates.length,images:audit}));
await fs.mkdir("qa-output",{recursive:true});await fs.writeFile("qa-output/news-candidates.json",JSON.stringify(candidates,null,2));await fs.writeFile("qa-output/image-audit.json",JSON.stringify(audit,null,2));
