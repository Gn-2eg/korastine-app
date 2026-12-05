import fs from "node:fs/promises";
import {validMetadata,metadataKey} from "./source-evidence.mjs";
// Reviewed names are scoped to their competition; no fuzzy, time-only or reversed-pair match.
export const aliases={
 "eng.1":[["Tottenham Hotspur","توتنام هوتسبر","توتنهام"],["Fulham","فولام"],["Chelsea","تشيلسي"],["Liverpool","ليفربول"],["Leeds United","ليدز يونايتد"],["Ipswich Town","إبسويتش تاون"],["Aston Villa","أستون فيلا"],["Crystal Palace","كريستال بالاس"],["AFC Bournemouth","بورنموث"],["Hull City","هال سيتي"],["Manchester United","مانشستر يونايتد"],["Coventry City","كوفنتري سيتي"],["Nottingham Forest","نوتنجهام فورست"],["Brighton & Hove Albion","برايتون"],["Brentford","برينتفورد"],["Manchester City","مانشستر سيتي"],["Everton","إيفرتون"],["Newcastle United","نيوكاسل يونايتد"],["Sunderland","سندرلاند"],["Arsenal","أرسنال"]],
 "esp.1":[["Alavés","Alaves","ديبورتيفو ألافيس"],["Espanyol","إسبانيول"],["Racing Santander","راسينج سانتاندير"],["Deportivo","ديبورتيفو لاكورونيا"],["Rayo Vallecano","رايو فايكانو"],["Levante","ليفانتي"],["Villarreal","فياريال"],["Real Sociedad","ريال سوسيداد"],["Barcelona","برشلونة"],["Celta Vigo","سيلتا فيجو","سيلتا فيغو"],["Athletic Club","أتليتك بلباو","أتلتيك بلباو"],["Real Madrid","ريال مدريد"],["Getafe","خيتافي"],["Valencia","فالنسيا"],["Atlético Madrid","أتلتيكو مدريد"],["Real Betis","ريال بيتيس"]],
 "ita.1":[["Bologna","بولونيا"],["AS Roma","روما"],["Juventus","يوفنتوس"],["Udinese","أودينيزي"],["Lazio","لاتسيو"],["Atalanta","أتلانتا","أتالانتا"],["Genoa","جنوى"],["Torino","تورينو"],["AC Milan","ميلان"],["Parma","بارما"],["Monza","مونزا"],["Como","كومو"],["Frosinone","فروسينوني"],["Internazionale","إنتر ميلان","إنتر"],["Napoli","نابولي"],["Lecce","ليتشي"]],
 "ita.coppa_italia":[["Juventus","يوفنتوس"],["Sassuolo","ساسولو"]],
 "fra.1":[["Toulouse","تولوز"],["Paris Saint-Germain","باريس سان جيرمان"],["Lille","ليل"],["AJ Auxerre","أوكسير"],["Strasbourg","ستراسبورج"],["Lorient","لوريان"],["Paris FC","باريس"],["Le Mans","لو مان"],["AS Monaco","موناكو"],["Angers","أنجيه"],["Lens","لانس"],["Le Havre AC","لو هافر"],["Troyes","تروا"],["Lyon","أولمبيك ليون"],["Stade Rennais","ستاد رين"],["Brest","ستاد بريست 29"],["Marseille","أولمبيك مارسيليا"],["Nice","نيس"]],
 "ger.1":[["Bayern Munich","بايرن ميونيخ","بايرن ميونخ"],["SC Paderborn 07","بادربورن"],["Schalke 04","شالكه"],["Borussia Dortmund","بوروسيا دورتموند"],["SV Elversberg","إلفيرسبيرج"],["VfB Stuttgart","شتوتجارت"]],
 "ksa.1":[["Neom SC","نيوم"],["Al Kholood","الخلود"],["Al Khaleej","الخليج"],["Al Ittihad","الاتحاد"],["Al Ahli","الأهلي"],["Al Faisaly","الفيصلي"],["Al Nassr","النصر"],["Al Qadsiah","القادسية"],["Al Fayha","الفيحاء"],["Al Fateh","الفتح"],["Al Riyadh","الرياض"],["Al Hazem","الحزم"]],
 "tur.1":[["Galatasaray","جالاتاسراي","جالطة سراي"],["Caykur Rizespor","تشايكور ريزه سبور"]],
 "caf.champions":[["MC Alger","مولودية الجزائر"],["Zamalek","الزمالك"],["Orlando Pirates","أورلاندو بايرتس"],["RSB Berkane","نهضة بركان"],["Club Africain","الإفريقي"],["Young Africans","يانج أفريكانز"],["Maghreb As De Fès","المغرب الفاسي"],["Al Hilal Omdurman","الهلال"],["Colombe Sportiv Du Dja Et Lobo","كولمبي سبورتيف"],["Simba SC","سيمبا"],["Horoya","هوريا"],["Pyramids FC","بيراميدز"],["Wiliete SC","ويلييتي سبورت"],["Petro de Luanda","بترو أتلتيكو"]],
 "caf.confed":[["Red Arrows","ريد أروز"],["AS Maniema Union","مانيما يونيون"],["Singida Black Stars","سينجيدا بلاك ستارز"],["CR Belouizdad","شباب بلوزداد"],["CD Primeiro de Agosto","بريميرو دي أجوستو"],["Raja Casablanca","الرجاء البيضاوي"],["Al Ahli Tripoli","الأهلي طرابلس"],["AS FAR","الجيش الملكي"],["Associação Black Bulls","بلاك بولز"],["USM Alger","اتحاد العاصمة"],["ASKO Kara","أسكو دو كارا"],["Al Ahly","الأهلي"],["Réal Bamako","ريال باماكو"],["Club Sportif Sfaxien","الصفاقسي"]]
};
const labels={"eng.1":["الدوري الإنجليزي الممتاز","الدوري الإنجليزي"],"esp.1":["الدوري الإسباني"],"ita.1":["الدوري الإيطالي"],"ita.coppa_italia":["كأس إيطاليا"],"fra.1":["الدوري الفرنسي"],"ger.1":["الدوري الألماني"],"ksa.1":["الدوري السعودي للمحترفين","دوري روشن السعودي","دوري روشن"],"tur.1":["الدوري التركي","الدوري التركي الممتاز"],"caf.champions":["دوري أبطال إفريقيا","دوري أبطال أفريقيا"],"caf.confed":["كأس الكونفدرالية","كأس الكونفدرالية الإفريقية","كأس الكونفدرالية الأفريقية"]};
export const tvCompetition=lg=>Object.keys(labels).find(c=>labels[c].some(x=>metadataKey(x)===metadataKey(lg)));
export const tvLabel=comp=>labels[comp]?.[0];
export function teamKey(comp,name){
 const k=metadataKey(name),groups=(aliases[comp]||[]).filter(g=>g.some(x=>metadataKey(x)===k));
 return groups.length===1?metadataKey(groups[0][0]):k;
}
export function boardFixtures(snapshots){
 const rows=[];
 for(const snap of snapshots)for(const [comp,b] of Object.entries(snap?.boards||{})){
  if(!labels[comp])continue;
  for(const e of b.events||[]){
   const t=e.status?.type;if(!t||!["pre","in","post"].includes(t.state)||e.ksRetained||/CANCEL|POSTPON|SUSPEND|ABANDON|FORFEIT|UNVERIFIED/i.test(t.name||""))continue;
   const cs=e.competitions?.[0]?.competitors||[],home=cs.find(x=>x.homeAway==="home"),away=cs.find(x=>x.homeAway==="away"),kick=Date.parse(e.date);
   if(cs.length!==2||!/^\d+$/.test(String(e.id))||!/^\d+$/.test(String(home?.team?.id))||!/^\d+$/.test(String(away?.team?.id))||String(home.team.id)===String(away.team.id)||!Number.isFinite(kick)||!validMetadata(home.team.displayName)||!validMetadata(away.team.displayName))continue;
   rows.push({comp,id:String(e.id),kick,home:home.team.displayName,away:away.team.displayName,homeId:String(home.team.id),awayId:String(away.team.id),state:t.state,hs:home.score,as:away.score});
  }
 }
 return rows;
}
export async function readTvFixtures(rows,now=Date.now(),dir="scoreboards"){
 const days=new Set();
 for(const r of rows)if(Number.isFinite(r.kick))days.add(new Date(r.kick).toISOString().slice(0,10).replaceAll("-",""));
 for(let i=-2;i<=2;i++)days.add(new Date(now+i*86400000).toISOString().slice(0,10).replaceAll("-",""));
 const boards=[];
 for(const d of days)try{const j=JSON.parse(await fs.readFile(dir+"/"+d+".json","utf8"));if(j.day===d)boards.push(j)}catch(e){if(e.code!=="ENOENT")throw e}
 return boardFixtures(boards);
}
export function matchTvFixture(r,fixtures){
 const comp=tvCompetition(r.lg),h=teamKey(comp,r.sourceHome||r.home),a=teamKey(comp,r.sourceAway||r.away);
 if(!comp||!h||!a||h===a||!Number.isFinite(r.kick))return null;
 const found=fixtures.filter(f=>f.comp===comp&&f.kick===r.kick&&teamKey(comp,f.home)===h&&teamKey(comp,f.away)===a);
 return found.length===1?found[0]:null;
}
export function normalizeTvRows(rows,fixtures){
 let matched=0,changed=0;
 const out=rows.map(r=>{
  const f=matchTvFixture(r,fixtures);if(!f)return r;
  matched++;
  if(r.home===f.home&&r.away===f.away)return r;
  changed++;
  return {...r,sourceHome:r.sourceHome||r.home,sourceAway:r.sourceAway||r.away,home:f.home,away:f.away};
 });
 return {rows:out,matched,changed};
}
export function restoreTvSourceNames(r){
 if(!r.sourceHome&&!r.sourceAway)return r;
 const {sourceHome,sourceAway,...rest}=r;
 return {...rest,home:sourceHome||r.home,away:sourceAway||r.away};
}
