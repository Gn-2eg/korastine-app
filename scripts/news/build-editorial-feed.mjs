import fs from "node:fs/promises";
import assert from "node:assert/strict";
const schema="korastine.news.v1",now=Date.now();
const seed=JSON.parse(await fs.readFile("scripts/news/editorial-seed.json","utf8"));
let approvedImages={};try{approvedImages=JSON.parse(await fs.readFile("news/images/approved.json","utf8"))}catch(e){if(e.code!=="ENOENT")throw e}
async function approvedImage(id){const a=approvedImages[id];if(!a)return null;const i=a.image;assert.ok(a.author&&a.license_url&&a.original_file&&i.credit&&i.caption);for(const [k,limit] of [["thumb",60000],["hero",160000]]){assert.match(i[k],/^news\/images\/[A-Za-z0-9_-]+\.webp$/);const b=await fs.readFile(i[k]);assert.ok(b.length<=limit&&b.toString("ascii",0,4)==="RIFF"&&b.toString("ascii",8,12)==="WEBP")}return i}
function publication(html){
 const dates=[];
 for(const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  try{
   const walk=x=>{if(Array.isArray(x)){x.forEach(walk);return}if(!x||typeof x!=="object")return;
    if([x["@type"]].flat().some(t=>/^(?:NewsArticle|Article|ReportageNewsArticle|BlogPosting)$/.test(t))&&typeof x.datePublished==="string")dates.push(x.datePublished);
    if(x["@graph"])walk(x["@graph"]);
   };walk(JSON.parse(m[1]));
  }catch{}
 }
 for(const m of html.matchAll(/<meta\b[^>]*>/gi)){
  const attrs=Object.fromEntries([...m[0].matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(a=>[a[1].toLowerCase(),a[2]]));
  if(attrs.property==="article:published_time"||attrs.itemprop==="datePublished")dates.push(attrs.content);
 }
 const valid=[...new Set(dates.filter(s=>typeof s==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)$/.test(s)).map(s=>Date.parse(s)).filter(t=>Number.isFinite(t)&&t<=now&&t>=now-7*86400000))];
 if(!valid.length||Math.max(...valid)-Math.min(...valid)>60000)throw Error("Missing or inconsistent source publication time");
 return new Date(valid[0]).toISOString();
}
function validText(s,max){return typeof s==="string"&&s.trim().length>0&&s.length<=max&&!/[<>]/.test(s)}
const ids=new Set(),items=[],articles={};
for(const row of seed){
 try{
  assert.match(row.id,/^[A-Za-z0-9_-]{4,64}$/);assert.ok(!ids.has(row.id));assert.ok(validText(row.headline,200)&&row.headline.length>=8&&validText(row.summary,300));assert.ok(row.teams.length<=4);
  const url=new URL(row.source.url);assert.equal(url.origin,"https://www.winwin.com");assert.ok(/^\/(?:كرة-قدم\/)?الأخبار\//.test(decodeURIComponent(url.pathname)));
  const r=await fetch(url,{redirect:"follow",signal:AbortSignal.timeout(15000)});
  if([401,403,429].includes(r.status))throw new Error("Source refused access; stop further requests");
  assert.ok(r.ok&&new URL(r.url).origin===url.origin&&r.headers.get("content-type")?.includes("text/html"),"Unexpected source response");
  const html=await r.text();assert.ok(Buffer.byteLength(html)<=8*1024*1024);
  const actual=new URL(r.url);assert.equal(decodeURIComponent(actual.pathname).replace(/^\/كرة-قدم\//,"/").replace(/\/$/,""),decodeURIComponent(url.pathname).replace(/^\/كرة-قدم\//,"/").replace(/\/$/,""),"Article identity changed");
  const published_at=publication(html);
  if(row.evidenceTerms)assert.ok(row.evidenceTerms.every(term=>html.includes(term)),"Missing expected article evidence");
  const {body,evidenceTerms,...item}=row;assert.ok(body.length>=2&&body.length<=5&&body.every(b=>b.type==="paragraph"&&validText(b.text,4000)));
  if(item.kind==="transfer")assert.equal(item.transfer.status,"rumour");
  Object.assign(item,{published_at,is_breaking:false,image:await approvedImage(item.id)});ids.add(row.id);items.push(item);
  articles[item.id]={schema,...item,body};console.log("NEWS_VERIFIED",item.id,published_at);
 }catch(e){console.log("NEWS_SKIP",row.id,e.message);if(/refused access/.test(e.message))break}
 await new Promise(r=>setTimeout(r,1500));
}
assert.ok(items.length>0,"No verified news; preserve prior feed, do not publish empty replacement");
items.sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at));
const total_pages=Math.ceil(items.length/20),files={};
for(let i=1;i<=total_pages;i++)files["news/feed/page-"+i+".json"]={schema,generated_at:new Date(now).toISOString(),page:i,page_size:20,total_pages,items:items.slice((i-1)*20,i*20)};
for(const [id,a] of Object.entries(articles))files["news/articles/"+id+".json"]=a;
for(const [p,data] of Object.entries(files)){const s=JSON.stringify(data,null,2)+"\n";assert.ok(Buffer.byteLength(s)<200000);await fs.mkdir(p.slice(0,p.lastIndexOf("/")),{recursive:true});await fs.writeFile(p,s)}
console.log("NEWS_DATA_PASS",JSON.stringify({items:items.length,total_pages,files:Object.keys(files).length}));
console.log("NEWS_EXPORT",JSON.stringify(files));
