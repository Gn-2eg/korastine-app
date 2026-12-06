import fs from "node:fs/promises";
import crypto from "node:crypto";
import assert from "node:assert/strict";
const schema="korastine.news.v1",now=Date.now();
const read=async p=>JSON.parse(await fs.readFile(p,"utf8"));
const write=async(p,x)=>{const s=JSON.stringify(x,null,2)+"\n";if(await fs.readFile(p,"utf8").catch(()=>"")!==s)await fs.writeFile(p,s)};
const placeholder=/هذا العنوان منشور|لم نضف نص|التغطية الأصلية من رابط|متابعة لأحدث مستجدات كرة القدم|عنوان من المصدر|التفاصيل الكاملة متاحة عبر رابط|لا تتوفر تفاصيل|لم يتم توفير محتوى/;
const normalize=x=>String(x||"").normalize("NFKC").replace(/[\u064b-\u065f\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/[^\p{L}\p{N}]+/gu," ").trim().toLowerCase();
const bodyText=a=>Array.isArray(a?.body)?a.body.filter(x=>x?.type==="paragraph"&&typeof x.text==="string").map(x=>x.text.trim()):[];
export function articleQuality(a){
 const p=bodyText(a),body=p.join(" ");
 if(!a||typeof a.headline!=="string"||a.headline.length<12||typeof a.summary!=="string"||a.summary.length<32||placeholder.test(a.headline+" "+a.summary+" "+body))return false;
 if(!Number.isFinite(Date.parse(a.published_at))||Date.parse(a.published_at)>Date.now()+60000||!/^https:\/\//.test(a.source?.url||""))return false;
 if(p.length<2||body.length<125||new Set(p.map(normalize)).size!==p.length)return false;
 if(!/[\u0600-\u06ff]/.test(body)||/[<>]/.test(body))return false;
 return true;
}
// Exact reviewed mappings. Never accept crowd, venue or senior squad photographs as a substitute for the named person or youth squad.
const photos={
 "chelsea-liverpool-postmatch-20261205":["تشيلسي","Cfc_v_liv5wik.jpg"],
 "ww-52ee88c3dcae441e135404c5":["إبراهيم دياز","Diaz_Milan_2022.jpg"],
 "ww-f23968a1ae144031dfa19aa1":["عصام الحضري","Essam_El-Hadary_in_World_Cup_2018.jpg"],
 "ww-1ea4f624d5a3555fd979a1c4":["حسام حسن","Hossam_Hassan.png"],
 "ww-2b01d82ea08af36a6175cc8a":["بلومي","Mohamed_Belloumi_2026.jpg"],
 "ww-d382c01a5d3e39f6df430b56":["عمر مرموش","Omar_Marmoush_in_2023.jpg"],
 "ww-837c5826f0640309599e16a1":["أنيس حاج موسى","MCI_VS_FER_2024_(Anis_Hadj_Moussa).jpg"],
 "ww-e193101b18d7cfd4c5d5f104":["إندريك","Endrick-Palmeiras-Liverpool-abr24-2.jpg"],
 "zamalek-said-role-20261205":["عبد الله السعيد","Abdallah_Said.jpg"],
 "stuttgart-el-khannouss-role-20261205":["بلال الخنوس","Bilal_El_Khannouss_against_Paraguay.jpg"],
 "upamecano-transfer-reports-20261204":["أوباميكانو","Dayot_Upamecano_France_v_Sweden_6.30.26-119.jpg"],
 "ww-d5f987f000ebc3bbb3a2e689":["المغرب الفاسي","Stade_El_Massira_1.jpg"],
 "europe-saturday-fixtures-20261205":["تشيلسي","Chelsea_1_Liverpool_0_(41947684632).jpg"]
};
export function photoQuality(a,credits){
 const im=a.image;if(!im)return false;
 if(im.type==="ai_illustration"){
  const c=credits[a.id],h=crypto.createHash("sha256").update(a.headline+"\n"+a.summary).digest("hex");
  return c?.type==="ai_illustration"&&["@cf/black-forest-labs/flux-1-schnell","instinct"].includes(c.model)&&c.review==="visual-model-pass"&&c.article_sha256===h&&/^[a-f0-9]{64}$/.test(c.thumb_sha256||"")&&/^[a-f0-9]{64}$/.test(c.hero_sha256||"")&&im.caption==="صورة توضيحية مولدة بالذكاء الاصطناعي"&&im.credit==="KORASTINE AI"&&!im.original&&!im.license&&im.thumb==="news/images/"+a.id+"-ai-480.webp"&&im.hero==="news/images/"+a.id+"-ai-960.webp";
 }
 let p=photos[a.id]; const c=credits[a.id];
 if(!p&&a.subject&&c){const candidates=Object.values(photos).filter(x=>normalize(x[0])===normalize(a.subject)&&normalize(a.headline+" "+a.summary).includes(normalize(x[0])));if(candidates.length===1)p=candidates[0]}

 if(!p||!c||!normalize(a.headline+" "+a.summary).includes(normalize(p[0])))return false;
 let original;try{original=decodeURIComponent(c.original).split("File:")[1]}catch{return false}
 return original===p[1]&&im.original===c.original&&im.license===c.license&&im.credit?.includes(c.author)&&im.thumb==="news/images/"+a.id+"-photo-480.webp"&&im.hero==="news/images/"+a.id+"-photo-960.webp"&&/أرشيفية/.test(im.caption||"");
}
async function main(){
 const check=process.argv.includes("--check");
 const first=await read("news/feed/page-1.json"),all=[];
 for(let i=1;i<=first.total_pages;i++)all.push(...(await read("news/feed/page-"+i+".json")).items);
 const credits=await read("news/images/photo-credits.json");
 const reviewed=await read("scripts/news/reviewed-editorial-2026-12-06.json"),drafts=new Map(reviewed.map(x=>[x.id,x]));
 const out=[],ids=new Set(),keys=new Set(),urls=new Set(),held=[],fixed=[],badImages=[];
 for(const i of all){
  const a=await read("news/articles/"+i.id+".json").catch(()=>null);if(!a){held.push(i.id);continue}
  const d=drafts.get(i.id);drafts.delete(i.id);
  if(d&&!check){Object.assign(a,{headline:d.headline,summary:d.summary,body:d.body.map(text=>({type:"paragraph",text})),category:d.category,subject:d.subject,...(d.sources?{sources:d.sources}:{})});fixed.push(i.id)}
  if(!articleQuality(a)){held.push(i.id);continue}
  if(!a.category)a.category=a.kind==="transfer"?"الانتقالات":a.competition?.name||"كرة القدم";
  if(a.image&&!photoQuality(a,credits)){badImages.push(a.id);a.image=null}
  const key=normalize(a.headline),url=a.source.url.replace(/\/$/,"");if(ids.has(a.id)||keys.has(key)||urls.has(url)){held.push(a.id);continue}
  ids.add(a.id);keys.add(key);urls.add(url);
  const {body,subhead,...item}=a;out.push(item);
  if(!check)await write("news/articles/"+a.id+".json",a);
 }
 if(!check)for(const d of drafts.values()){
  const prior=await read("news/articles/"+d.id+".json").catch(()=>null);
  const pub=d.published_at||prior?.published_at,source=d.source||prior?.source;
  if(!source||!Number.isFinite(Date.parse(pub))||Date.parse(pub)<now-7*86400000||Date.parse(pub)>now)continue;
  const a={...(prior||{}),schema,id:d.id,kind:prior?.kind||"news",headline:d.headline,summary:d.summary,category:d.category,subject:d.subject,body:d.body.map(text=>({type:"paragraph",text})),competition:prior?.competition||null,teams:d.teams||prior?.teams||[],source,published_at:pub,is_breaking:false,image:prior?.image||null,...(d.sources?{sources:d.sources}:{})};
  if(a.image&&!photoQuality(a,credits))a.image=null;
  if(!articleQuality(a)||keys.has(normalize(a.headline))||urls.has(a.source.url.replace(/\/$/,"")))continue;
  const {body,...item}=a;out.push(item);await write("news/articles/"+a.id+".json",a);fixed.push(a.id);
 }
 if(check){assert.equal(held.length,0,JSON.stringify(held));assert.equal(badImages.length,0,JSON.stringify(badImages));assert.equal(out.length,all.length);for(const i of all){const a=await read("news/articles/"+i.id+".json");assert.equal(i.headline,a.headline);assert.equal(i.summary,a.summary);assert.deepEqual(i.image,a.image)}}
 else{
  out.sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at)||a.id.localeCompare(b.id));const total=Math.ceil(out.length/20);assert.ok(total>0&&total<=5);
  for(let p=1;p<=total;p++){const f="news/feed/page-"+p+".json",items=out.slice((p-1)*20,p*20),old=await read(f).catch(()=>null);const same=old&&old.total_pages===total&&JSON.stringify(old.items)===JSON.stringify(items);await write(f,{schema,generated_at:same?old.generated_at:new Date(now).toISOString(),page:p,page_size:20,total_pages:total,items})}
  // Leave historical article files intact. Empty stale feed pages, not articles.
  for(let p=total+1;p<=first.total_pages;p++)await write("news/feed/page-"+p+".json",{schema,generated_at:new Date(now).toISOString(),page:p,page_size:20,total_pages:total,items:[]});
 }
 console.log("NEWS_EDITORIAL_QUALITY",JSON.stringify({reviewed:all.length,published:out.length,photos:out.filter(x=>x.image).length,held,rewritten:fixed,rejectedImages:badImages,sources:[...new Set(out.map(x=>x.source.name))],empty:0}));
}
if(process.argv[1]?.endsWith("editorial-quality.mjs"))await main();
