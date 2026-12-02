// Public HTML parsers. Fail closed if identity/date or known markup cannot be validated.
const clean=s=>String(s??"").replace(/<[^>]*>/g," ").replace(/&nbsp;|&#160;/g," ").replace(/&amp;/g,"&").replace(/\s+/g," ").trim();
const spanValues=s=>[...s.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>/gi)].map(x=>clean(x[1])).filter(Boolean);
const monthNames=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
function cairoTime(y,m,d,h,min){
 // Convert a Cairo wall-clock time using IANA TZ, rejecting nonexistent times.
 const local=Date.UTC(y,m,d,h,min);
 const fmt=new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
 for(const off of [2,3]){
  const utc=local-off*3600000,p=Object.fromEntries(fmt.formatToParts(utc).map(x=>[x.type,x.value]));
  if(+p.year===y&&+p.month===m+1&&+p.day===d&&+p.hour===h&&+p.minute===min)return utc;
 }
 throw Error("Unresolved Cairo kickoff");
}
export function parseBtolatDetail(html,id){
 const title=clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
 const match=title.match(/^(?:معلومات|تشكيل) مباراة (.+?) (?:و|ضد) (.+?) (?:فى|في) (.+?) (?:السبت|الأحد|الاحد|الإثنين|الاثنين|الثلاثاء|الأربعاء|الاربعاء|الخميس|الجمعة)\s*,?\s*(\d{1,2})\s+(\S+)\s+(\d{4})\s*-\s*بطولات$/);
 if(!match)throw Error("Unrecognized Btolat title");
 const [,home,away,comp,day,month,year]=match;
 const monthIndex=monthNames.indexOf(month);
 const getLi=filename=>[...html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map(x=>x[1]).find(x=>x.includes("/assets/images/"+filename+".png"))??"";
 const time=spanValues(getLi("stopwatch"))[0]?.match(/^(\d{1,2}):(\d{2})\s*(ص|م)$/);
 if(monthIndex<0||!time||+time[1]<1||+time[1]>12||+time[2]>59)throw Error("Unrecognized Btolat kickoff");
 const [,hour,minute,period]=time;
 const date=cairoTime(+year,monthIndex,+day,(+hour%12)+(period==="م"?12:0),+minute);
 const tv=spanValues(getLi("television"));
 const out={source:"btolat",id:String(id),home,away,comp,date,venue:spanValues(getLi("field"))[0],referee:spanValues(getLi("referee"))[0],channel:tv[0],commentator:tv[1]};
 return out;
}
export function inspectWinwin(html){
 const scripts=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
 const events=scripts.flatMap(x=>{try{const j=JSON.parse(x[1]);return j["@graph"]??[j]}catch{return []}}).filter(x=>x["@type"]==="SportsEvent");
 return events.map(e=>({name:e.name,startDate:e.startDate,homeTeam:e.homeTeam,awayTeam:e.awayTeam,location:e.location,eventStatus:e.eventStatus,keys:Object.keys(e)}));
}
