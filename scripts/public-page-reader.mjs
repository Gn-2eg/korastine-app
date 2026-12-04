// Server-side reader for public HTML only. No private API requests.
const origin="https://www.fotmob.com";
const slug=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/['’]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
export function parsePublicPage(html){
 const m=html.match(/<script[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
 if(!m)throw Error("Missing public page state");
 const p=JSON.parse(m[1]).props?.pageProps;
 if(!p||typeof p!=="object"||Array.isArray(p))throw Error("Invalid page state");
 return p;
}
export function validateLeague(p,m){
 const d=p?.details,rows=p?.fixtures?.allMatches;
 if(d?.id!==m.id||d.country!==m.country||d.name!==m.name||!d.selectedSeason||d.selectedSeason!==d.latestSeason||!Array.isArray(rows)||!rows.length)throw Error("League identity or current season mismatch");
 const seen=new Set();
 for(const r of rows){const id=String(r?.id??"");if(!/^\d+$/.test(id)||seen.has(id)||!r.home?.name||!r.away?.name||!Number.isFinite(Date.parse(r.status?.utcTime)))throw Error("Invalid or duplicate fixture");seen.add(id)}
 return p;
}
export function createPublicReader({fetcher=fetch,pause=1500}={}){
 let refused=false,last=0;
 async function read(path){
  if(refused)throw Error("Source access refused; requests stopped");
  const u=new URL(path,origin);
  if(u.origin!==origin||!/^\/(leagues|matches)\//.test(u.pathname))throw Error("Unexpected public page URL");
  const delay=Math.max(0,pause-(Date.now()-last));if(delay)await new Promise(r=>setTimeout(r,delay));
  last=Date.now();
  const r=await fetcher(u,{signal:AbortSignal.timeout(15000),redirect:"follow"});
  if([401,403,429].includes(r.status)){refused=true;throw Error("Source access refused: "+r.status)}
  if(!r.ok||new URL(r.url).origin!==origin||!r.headers.get("content-type")?.includes("text/html"))throw Error("Unexpected page response "+r.status);
  const html=await r.text();if(Buffer.byteLength(html)>12*1024*1024)throw Error("Page size limit");
  return parsePublicPage(html);
 }
 return {league:async m=>validateLeague(await read("/leagues/"+m.id+"/fixtures/"+slug(m.name)),m),match:async fixture=>{
  const path=fixture?.pageUrl;
  if(typeof path!=="string"||!path.startsWith("/matches/"))throw Error("No public match link");
  const p=await read(path);
  if(String(p.general?.matchId)!==String(fixture.id)||String(p.general?.homeTeam?.id)!==String(fixture.home?.id)||String(p.general?.awayTeam?.id)!==String(fixture.away?.id)||Date.parse(p.header?.status?.utcTime)!==Date.parse(fixture.status?.utcTime))throw Error("Match identity mismatch");
  return p;
 },get refused(){return refused}};
}
