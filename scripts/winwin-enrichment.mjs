// Public page enrichment only. Winwin's timezone-less clock is not used to create or reschedule fixtures.
const origin="https://www.winwin.com";
const clean=s=>String(s??"").normalize("NFKD").replace(/\p{M}/gu,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const aliases=[["CR Belouizdad","CR Bélouizdad","شباب بلوزداد"],["AS Douanes","Douanes","الجمارك"]];
const team=s=>{const k=clean(s);return aliases.find(a=>a.some(x=>clean(x)===k))?.[0]??k};
const compMap={1297:"caf.confed"};
const id=x=>/^\d{1,18}$/.test(String(x??""));
const valid=x=>typeof x==="string"&&x.trim().length>0&&x.length<=160&&!/[<>]/.test(x)&&!/^(unknown|tbd|غير محدد)$/i.test(x);
function publicPath(value){
 try{const u=new URL(value,origin);const p=decodeURIComponent(u.pathname);return u.origin===origin&&p.startsWith("/كرة-قدم/مباراة/")&&p.split("/").length===4&&!u.search&&!u.hash?u.pathname:null}catch{return null}
}
export function parseWinwinState(html){
 const raw=html.match(/<script\b[^>]*id=["']ng-state["'][^>]*>([\s\S]*?)<\/script>/i);
 if(!raw)throw Error("Missing public Winwin state");return JSON.parse(raw[1]);
}
export function parseWinwinMatch(html,path){
 const state=parseWinwinState(html),found=[];
 for(const [key,m] of Object.entries(state)){
  const k=key.match(/^api-https---www-winwin-com-api-matches-(\d+)-v-01$/);
  if(!k||!m||String(m.id)!==k[1]||publicPath(m.link)!==publicPath(path)||!publicPath(path))continue;
  const comp=compMap[m.league?.id];
  if(!comp||!id(m.team1?.id)||!id(m.team2?.id)||m.team1.id===m.team2.id||!valid(m.team1.name)||!valid(m.team2.name)||m.status!=="ended")continue;
  if(!Number.isInteger(m.team1Score)||!Number.isInteger(m.team2Score)||m.team1Score<0||m.team2Score<0||m.team1Score>99||m.team2Score>99)continue;
  if(!/^\d{4}-\d\d-\d\dT00:00:00\.000Z$/.test(m.date||"")||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(m.kickoffTime||""))continue;
  const channels=[...new Set((Array.isArray(m.matchChannels)?m.matchChannels:[]).map(c=>c?.name).filter(valid))];
  found.push({source:"winwin",id:k[1],comp,home:m.team1.name,away:m.team2.name,homeId:String(m.team1.id),awayId:String(m.team2.id),day:m.date.slice(0,10),clock:m.kickoffTime,hs:m.team1Score,as:m.team2Score,channel:channels.length===1?channels[0]:undefined,venue:valid(m.stadium)?m.stadium:undefined});
 }
 return found.length===1?found[0]:null;
}
export function matchWinwinEvent(events,comp,obs){
 if(!obs||comp!==obs.comp||!compMap[1297]||obs.source!=="winwin")return null;
 const hits=events.filter(e=>{
  const d=Date.parse(e.date),cs=e.competitions?.[0]?.competitors;
  if(!id(e.id)||!Number.isFinite(d)||!Array.isArray(cs)||cs.length!==2||e.status?.type?.state!=="post"||e.status?.type?.completed!==true)return false;
  const h=cs.find(c=>c.homeAway==="home"),a=cs.find(c=>c.homeAway==="away");
  if(!id(h?.team?.id)||!id(a?.team?.id)||h.team.id===a.team.id||!String(h.score??"").match(/^\d+$/)||!String(a.score??"").match(/^\d+$/))return false;
  // Conservative corroboration: same named pair, competition, final score and UTC day/clock.
  // No global timezone assumption; unmatched wall times remain unresolved.
  return new Date(d).toISOString().slice(0,16)===obs.day+"T"+obs.clock&&team(h.team.displayName)===team(obs.home)&&team(a.team.displayName)===team(obs.away)&&Number(h.score)===obs.hs&&Number(a.score)===obs.as;
 });
 if(hits.length!==1)return null;
 const e=hits[0],cs=e.competitions[0].competitors,h=cs.find(c=>c.homeAway==="home"),a=cs.find(c=>c.homeAway==="away");
 // Stadium is intentionally not overwritten: other sources have disagreed.
 return {id:String(e.id),date:e.date,homeId:String(h.team.id),awayId:String(a.team.id),hs:obs.hs,as:obs.as,channel:obs.channel,source:"winwin"};
}
export function winwinPublicLinks(html){
 const state=parseWinwinState(html),p=state["page-info-/matches"];
 return [...new Set((Array.isArray(p?.structuredData)?p.structuredData:[]).filter(e=>e?.["@type"]==="SportsEvent"&&clean(e.organizer?.name)===clean("كأس الكونفيدرالية الإفريقية")).map(e=>publicPath(e.url)).filter(Boolean))].slice(0,8);
}
