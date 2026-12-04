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

// Parse the public lineup's explicit starter and substitute sections, not a guessed formation.
function divSections(html,className){
 const out=[],re=/<div\b[^>]*class=["']([^"']*)["'][^>]*>/gi;
 for(const m of html.matchAll(re)){
  if(!m[1].split(/\s+/).includes(className))continue;
  const start=m.index+m[0].length,tags=/<\/?div\b[^>]*>/gi;tags.lastIndex=start;let depth=1,t;
  while((t=tags.exec(html))){depth+=t[0].startsWith("</")?-1:1;if(!depth){out.push({index:m.index,end:tags.lastIndex,body:html.slice(start,t.index)});break}}
 }
 return out;
}
export function parseBtolatLineup(html,id){
 const obs=parseBtolatDetail(html,id);
 const containers=["teamHome","teamAway"].map(name=>divSections(html,name));
 if(containers.some(x=>x.length!==1))throw Error("Unverified lineup team containers");
 const teamContainers=containers.map(x=>x[0]);
 const named=teamContainers.map(x=>{
  const headers=divSections(x.body,"teamTitle");if(headers.length!==1)throw Error("Missing lineup team header");
  const a=headers[0].body.match(/<a\b[^>]*href=["']\/team\/(\d+)\/[^"']+["'][^>]*>([\s\S]*?)<\/a>/i);
  if(!a)throw Error("Missing lineup team ID");
  const labels=spanValues(a[2]);if(labels.length!==1)throw Error("Ambiguous lineup team name");
  return {id:a[1],name:labels[0]};
 });
 if(named[0].name!==obs.home||named[1].name!==obs.away||named[0].id===named[1].id)throw Error("Lineup team identity mismatch");
 const starts=teamContainers.flatMap(x=>divSections(x.body,"palyersBasic")),subs=teamContainers.flatMap(x=>divSections(x.body,"playersAdditional"));
 if(teamContainers.some(x=>divSections(x.body,"palyersBasic").length!==1||divSections(x.body,"playersAdditional").length!==1))throw Error("Ambiguous lineup roster");
 function players(section){
  const p=[];
  for(const a of section.body.matchAll(/<a\b[^>]*href=["']([^"']*\/player\/(\d+)\/[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)){
   const name=clean(a[3].match(/<span\b[^>]*class=["']playerName["'][^>]*>([\s\S]*?)<\/span>/i)?.[1]);
   const num=clean(a[3].match(/<span\b[^>]*class=["']playerNumber["'][^>]*>([\s\S]*?)<\/span>/i)?.[1]);
   if(!name||! /^\d{1,3}$/.test(num))throw Error("Invalid public player row");
   p.push({id:a[2],name,number:Number(num)});
  }
  if(new Set(p.map(x=>x.id)).size!==p.length)throw Error("Duplicate player");
  return p;
 }
 if(starts.length!==2||subs.length!==2||!(starts[0].end<=subs[0].index&&starts[1].end<=subs[1].index))throw Error("Unverified lineup section order");
 const sides=starts.map((s,i)=>({starters:players(s),substitutes:players(subs[i])}));
 if(sides.some(s=>s.starters.length!==11||s.substitutes.length>20))throw Error("Incomplete lineup");
 const all=sides.flatMap(s=>[...s.starters,...s.substitutes]);
 if(new Set(all.map(x=>x.id)).size!==all.length)throw Error("Overlapping lineup players");
 // Explicit side containers and independently matched team labels, never block order alone.
 return {...obs,lineupSections:sides,lineup:{home:{...named[0],...sides[0]},away:{...named[1],...sides[1]}}};
}
