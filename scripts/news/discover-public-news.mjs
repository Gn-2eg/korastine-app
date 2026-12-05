import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const origin='https://www.winwin.com';
export function canonicalArticle(value){
 try{const u=new URL(value,origin),p=decodeURIComponent(u.pathname);
 if(u.origin!==origin||u.username||u.password||!/^\/(?:كرة-قدم\/)?الأخبار\/[^/]+\/?$/.test(p))return null;
 u.search='';u.hash='';u.pathname=p.replace(/\/$/,'');return u.href
 }catch{return null}
}
export function discover(html){
 return [...new Set([...html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map(x=>canonicalArticle(x[1].replaceAll('&amp;','&'))).filter(Boolean))];
}
export function meta(html){
 const out={};
 for(const m of html.matchAll(/<meta\b[^>]*>/gi)){
  const a=Object.fromEntries([...m[0].matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(x=>[x[1].toLowerCase(),x[2]]));
  const key=a.property||a.name||a.itemprop;if(key&&a.content&&!out[key])out[key]=a.content;
 }
 return out;
}
let blocked=false;
async function read(url){
 if(blocked)throw Error('Source refused; no more requests');
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)});
 if([401,403,429].includes(r.status))blocked=true;
 if(!r.ok)throw Error('HTTP '+r.status);
 const html=await r.text();assert.ok(Buffer.byteLength(html)<12_000_000);return html;
}
assert.equal(canonicalArticle('https://evil.example/الأخبار/fake'),null);
assert.equal(canonicalArticle('/الأخبار/a/b'),null);
assert.equal(discover('<a href="/الأخبار/a?x=1">x</a><a href="/الأخبار/a">x</a>').length,1);
const prior=JSON.parse(await fs.readFile('news/feed/page-1.json','utf8'));
const home=await read(origin+'/'),links=discover(home);
assert.ok(links.length>0,'No public article links');
const known=new Set(prior.items.map(x=>canonicalArticle(x.source.url)));
const queue=links.filter(x=>!known.has(x)).slice(0,20);
const photos=[];
for(const x of process.argv.includes('--links-only')?[]:prior.items){
 if(blocked)break;
 await new Promise(r=>setTimeout(r,1500));
 try{
  const h=await read(x.source.url),m=meta(h);
  // A source image URL is not a reuse license. Store metadata for review only.
  const credit=m['image:credit']||m['og:image:credit']||m['creditText']||null;
  let candidate=null;try{const u=new URL(m['og:image']||'',origin);if(m['og:image']&&u.protocol==='https:'&&!u.username&&!u.password)candidate=u.href}catch{}
  photos.push({id:x.id,candidate,credit,reuseApproved:false});
 }catch(e){photos.push({id:x.id,error:e.message})}
}
await fs.mkdir('qa-output',{recursive:true});
await fs.writeFile('qa-output/news-discovery.json',JSON.stringify({observed_at:new Date().toISOString(),candidates:queue,photos},null,2));
console.log('NEWS_DISCOVERY_PASS',JSON.stringify({links:links.length,candidates:queue.length,photoCandidates:photos.filter(x=>x.candidate).length,approvedPhotos:0}));

console.log('PHOTO_REVIEW',JSON.stringify(photos.map(x=>({id:x.id,host:x.candidate?new URL(x.candidate).hostname:null,credit:x.credit??null,error:x.error??null}))));
