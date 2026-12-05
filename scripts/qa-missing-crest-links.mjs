import fs from "node:fs";
import assert from "node:assert/strict";
const index=JSON.parse(fs.readFileSync("logos/mirror-index.json","utf8"));
const src=fs.readFileSync("live.js","utf8");
const L=new Function("window","localStorage",src+";return window.KS_LIVE")({}, {getItem:()=>null,setItem:()=>{}});
const groups={
  "caf.champions": "132932 132916 132918 133210 133220 132908 19217 132919 132909 132931 18831 133222 133219 132933 133215 132910 132930 133213 132917 8004 132934 19417 133223 133218 133217 133216 133214 133221 132915 8054 132913 17795 22563 133224 22077 132935 10674 20854 19222 18628",
  "caf.confed": "132880 133124 133117 133123 133113 133108 133112 132896 133109 132891 133118 133107 132889 21984 132892 7979 133111 133114",
  "esp.copa_del_rey": "131463 131419 133832 131465 133833 22372 22432 133836 133838 12585 133839 133840 133841 133851 133834 9141 6825 20824 21713 21722 131412 3748 2571 133850 133843 133845",
  "ita.coppa_italia": "4002 4347 131554 131556 131836",
  "ksa.kings.cup": "21830 131748 22279 130901 22021"
};
const patch=[
  [
    "132880",
    "AFAD Plateau",
    "logos/afad-plateau.png"
  ],
  [
    "133124",
    "ASPL 2000",
    "logos/caf-as-port-louis-2000.png"
  ],
  [
    "133108",
    "Atomic Ngomé",
    "logos/caf-atomic-ngome.png"
  ],
  [
    "132896",
    "Diambars de Saly",
    "logos/diambars-fc.png"
  ],
  [
    "132889",
    "KMKM FC",
    "logos/caf-kmkm-sc.png"
  ],
  [
    "132892",
    "Panthere FC",
    "logos/panthere-sportive-du-nde.png"
  ],
  [
    "7979",
    "Rayon Sport",
    "logos/rayon-sports-fc.png"
  ]
];
for(const [id,home,path] of patch){
 assert.ok(index.files.includes(path));const b=fs.readFileSync(path);
 assert.ok(b.length>100&&b.length<2000000);
 assert.equal(b.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
 for(const side of ["home","away"]){
  const m={comp:"caf.confed",source:"espn",[side+"Id"]:id,[side+"Raw"]:home,[side]:home};
  assert.equal(L.logoCandidates(m,side)[0],path);
  assert.notEqual(L.logoCandidates({...m,comp:"eng.1"},side)[0],path);
 }
}
const report=[];
for(const [comp,list] of Object.entries(groups)){
 const ids=list.split(" "),real=ids.filter(id=>!["131554","131556"].includes(id));
 const restored=real.filter(id=>L.logoCandidates({comp,homeId:id,homeRaw:"",source:"espn"},"home").some(p=>index.files.includes(p)&&fs.existsSync(p)&&p!=="logos/unknown-club.svg"));
 report.push({comp,total:ids.length,real:real.length,restored:restored.length,remaining:real.length-restored.length});
}
assert.equal(report.reduce((n,x)=>n+x.real,0),92);
assert.ok(report.find(x=>x.comp==="caf.confed").restored>=15);
console.log("CREST_AUDIT_RESULT",JSON.stringify(report));
console.log("SEVEN_REUSED_CRESTS_PASS");
