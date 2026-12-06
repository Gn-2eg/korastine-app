import fs from "node:fs/promises";
import assert from "node:assert/strict";
import crypto from "node:crypto";
const inventory=JSON.parse(await fs.readFile("scripts/data/missing-crests-2026-12-06.json","utf8")).rows;
assert.equal(inventory.length,56);
assert.equal(new Set(inventory.map(x=>x.comp+":"+x.id)).size,56);
const teams=[
 ["3748","7862","pontevedra","Pontevedra"],["2571","8479","recreativo-huelva","Recreativo Huelva"],
 ["6825","2244","gimnastica-segoviana","Gimnástica Segoviana"],["12585","190055","tudelano","Tudelano"],
 ["9141","2243","don-benito","Don Benito"],["20824","770923","ud-llanera","UD Llanera"],
 ["21722","1394294","ce-manresa","CE Manresa"],["4002","6099","potenza","Potenza"],
 ["4347","8545","ravenna","Ravenna"],["131836","189481","union-brescia","Union Brescia"],
 ["22279","1017726","al-bukayriyah","Al Bukayriyah"]
];
const norm=s=>String(s||"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase();
const result=[],dir="crest-candidates";await fs.mkdir(dir,{recursive:true});
let refused=false;
async function get(url,max){
 if(refused)throw Error("source refused; stopped");
 const r=await fetch(url,{signal:AbortSignal.timeout(15000),redirect:"error"});
 if([401,403,429].includes(r.status))refused=true;
 if(!r.ok)throw Error("HTTP "+r.status);
 const b=Buffer.from(await r.arrayBuffer());if(b.length>max)throw Error("oversize");
 return {b,type:r.headers.get("content-type")};
}
for(const [id,providerId,slug,name] of teams){
 const row=inventory.find(x=>x.id===id);assert.ok(row);
 const page="https://www.fotmob.com/teams/"+providerId+"/overview/"+slug;
 const image="https://images.fotmob.com/image_resources/logo/teamlogo/"+providerId+".png";
 try{
  const {b}=await get(page,12000000);
  const html=b.toString("utf8"),title=html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]||"";
  if(!norm(title).includes(norm(name)))throw Error("team page title mismatch");
  if(!html.includes("/logo/teamlogo/"+providerId+".png"))throw Error("badge not referenced by page");
  await new Promise(r=>setTimeout(r,1200));
  const img=await get(image,1000000);
  if(img.b.subarray(0,8).toString("hex")!=="89504e470d0a1a0a"||img.b.length<2000)throw Error("invalid or tiny PNG");
  const width=img.b.readUInt32BE(16),height=img.b.readUInt32BE(20);
  if(width<64||height<64||width>2048||height>2048)throw Error("invalid dimensions");
  const file=dir+"/"+row.comp+"-"+id+".png";
  await fs.writeFile(file,img.b);
  result.push({...row,providerId,page,image,file,width,height,sha256:crypto.createHash("sha256").update(img.b).digest("hex"),status:"candidate: identity and image checked; visual and reuse review pending"});
 }catch(e){result.push({...row,page,status:"unverified",reason:String(e.message)});}
 if(refused)break;
 await new Promise(r=>setTimeout(r,1500));
}
const seen=new Map();for(const r of result.filter(x=>x.sha256)){if(seen.has(r.sha256)){r.status="duplicate image review";seen.get(r.sha256).status="duplicate image review"}else seen.set(r.sha256,r)}
await fs.writeFile(dir+"/report.json",JSON.stringify({checked:result.length,verified:result.filter(x=>x.status.startsWith("candidate")).length,refused,results:result},null,2)+"\n");
console.log("CREST_DISCOVERY",JSON.stringify({checked:result.length,verified:result.filter(x=>x.status.startsWith("candidate")).length,refused,results:result.map(({name,status,reason,width,height})=>({name,status,reason,width,height}))}));
