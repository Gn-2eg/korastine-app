import fs from "node:fs";
import fsp from "node:fs/promises";
import crypto from "node:crypto";
const src=fs.readFileSync("live.js","utf8"),window={},storage={getItem:()=>null,setItem:()=>{}};
const L=new Function("window","localStorage",src+";return window.KS_LIVE")(window,storage);
const candidates=new Set(),teams=new Map();
const hosts=new Set(["a.espncdn.com","media.api-sports.io","semedia.filgoal.com","upload.wikimedia.org","thumb.wikimedia.org","en.wikipedia.org","fr.wikipedia.org","www.thesportsdb.com","r2.thesportsdb.com"]);
function allowed(s){try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password&&hosts.has(u.hostname)}catch{return false}}
function add(s){if(typeof s==="string"&&allowed(s))candidates.add(s)}
function team(m,side){const list=L.logoCandidates(m,side);const key=m.comp+":"+(m[side+"Id"]||m[side+"Raw"]||m[side]);teams.set(key,{name:m[side+"Raw"]||m[side],list});list.forEach(add)}
for(const file of fs.readdirSync("scoreboards").filter(f=>/^\d{8}\.json$/.test(f))){
 const data=JSON.parse(fs.readFileSync("scoreboards/"+file,"utf8"));
 for(const [comp,b] of Object.entries(data.boards||{})){
  add(L.compLogo(comp));for(const l of b.leagues||[])for(const x of l.logos||[])add(x.href);
  for(const e of b.events||[])for(const c of e.competitions||[])for(const x of c.competitors||[]){const t=x.team;if(t?.id&&t.displayName)team({comp,homeId:t.id,homeRaw:t.displayName,homeLogo:t.logo},"home")}
 }
}
try{for(const m of JSON.parse(fs.readFileSync("fixtures.json","utf8")).matches||[]){const x={...m,comp:"egy"};team(x,"home");team(x,"away");add(m.leagueLogo)}}catch{}
await fsp.mkdir("logos/mirror",{recursive:true});
let prior={};try{prior=JSON.parse(fs.readFileSync("logos/mirror-index.json","utf8")).urls||{}}catch{}
const urls={},fail=[],dataByHash=new Map();let cursor=0,downloaded=0,reused=0;
const list=[...candidates].sort();
function ext(b){if(b.length>=24&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&b.readUInt32BE(16)>=24&&b.readUInt32BE(20)>=24)return "png";if(b.length>32&&b.toString("ascii",0,4)==="RIFF"&&b.toString("ascii",8,12)==="WEBP")return "webp";if(b.length>128&&b[0]===255&&b[1]===216&&b.at(-2)===255&&b.at(-1)===217)return "jpg";return null}
function digest(b){return crypto.createHash("sha256").update(b).digest("hex").slice(0,24)}
async function get(url){for(let i=0;i<4;i++){if(!allowed(url))throw Error("host");const r=await fetch(url,{redirect:"manual",signal:AbortSignal.timeout(10000),headers:{"User-Agent":"KORASTINE-Sports/1.0 (logo cache; https://korastine.de5.net/)"}});if([301,302,303,307,308].includes(r.status)){url=new URL(r.headers.get("location"),url).href;continue}if(!r.ok)throw Error("HTTP "+r.status);if(Number(r.headers.get("content-length"))>1500000)throw Error("too large");const reader=r.body.getReader(),chunks=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>1500000){await reader.cancel();throw Error("too large")}chunks.push(Buffer.from(value))}return Buffer.concat(chunks)}throw Error("redirect limit")}
await Promise.all(Array.from({length:6},async()=>{while(cursor<list.length){const url=list[cursor++];try{
 const old=prior[url];if(typeof old==="string"&&/^logos\/mirror\/[a-f0-9]{24}\.(png|webp|jpg)$/.test(old)&&fs.existsSync(old)){const b=fs.readFileSync(old);if(ext(b)&&old.includes(digest(b))){urls[url]=old;reused++;continue}}
 const b=await get(url),kind=ext(b);if(!kind)throw Error("not a supported raster image");const hash=digest(b),path="logos/mirror/"+hash+"."+kind;if(!fs.existsSync(path))await fsp.writeFile(path,b);urls[url]=path;downloaded++;
 }catch(e){fail.push({url,reason:e.message})}}}));
// Reject identical ESPN logo images used for three or more distinct team IDs, a likely generic badge.
const groups=new Map();for(const [url,path] of Object.entries(urls)){const m=/\/i\/teamlogos\/soccer\/\d+\/(\d+)\.png(?:\?|$)/.exec(url);if(m){if(!groups.has(path))groups.set(path,new Set());groups.get(path).add(m[1])}}
for(const [url,path] of Object.entries(urls))if((groups.get(path)?.size||0)>=3){delete urls[url];fail.push({url,reason:"shared generic badge"})}
const local=fs.readdirSync("logos").filter(f=>/\.(png|webp|jpe?g|svg)$/i.test(f)).map(f=>"logos/"+f);
const files=[...new Set([...local,...Object.values(urls)])].sort(),exists=new Set(files);
const unresolved=[...teams].filter(([k,v])=>!v.list.some(x=>exists.has(x)||urls[x])).map(([id,v])=>({id,name:v.name}));
await fsp.writeFile("logos/mirror-index.json",JSON.stringify({version:1,urls:Object.fromEntries(Object.entries(urls).sort(([a],[b])=>a.localeCompare(b))),files})+"\n");
await fsp.writeFile("scripts/logo-coverage.json",JSON.stringify({teams:teams.size,covered:teams.size-unresolved.length,unresolved,failed:fail},null,2)+"\n");
console.log("LOGO_COVERAGE",JSON.stringify({teams:teams.size,covered:teams.size-unresolved.length,unresolved:unresolved.length,downloaded,reused,failed:fail.length,files:files.length}));
if(!Object.keys(urls).length)process.exitCode=1;
