import fs from "node:fs/promises";
// Slim per-day boards: every field KSBoardRows consumes (teams, ids, logos, scores,
// status, venue, scoring details for goalIds), nothing else. Painted instantly on slow
// links as marked-saved data; live sources reconcile in place. Goal details stay
// on-demand via KSGoalDetails, so no feature is lost.
export function slimBoards(v,urlMap){
 const loc=u=>u;
 const boards={};
 for(const [lg,b] of Object.entries(v.boards||{})){
  if(!b||!Array.isArray(b.events)||!Number.isFinite(b.at))continue;
  boards[lg]={at:b.at,
   leagues:Array.isArray(b.leagues)&&b.leagues[0]?[{logos:(b.leagues[0].logos||[]).slice(0,1).map(l=>({href:l&&loc(l.href)}))}]:b.leagues,
   events:b.events.map(e=>{
    const c=(e.competitions||[])[0]||{},s=e.status||{};
    return {id:e.id,date:e.date,...(Number.isFinite(e.ksObservedAt)?{ksObservedAt:e.ksObservedAt}:{}),...(e.ksRetained===true?{ksRetained:true}:{}),...(e.ksComplement?{ksComplement:e.ksComplement}:{}),
     ...(e.ifNecessary===true?{ifNecessary:true}:{}),
     status:{...(s.displayClock?{displayClock:s.displayClock}:{}),type:s.type?{state:s.type.state,name:s.type.name,detail:s.type.detail,shortDetail:s.type.shortDetail,completed:s.type.completed}:{}},
     competitions:[{
      ...(c.ifNecessary===true?{ifNecessary:true}:{}),
      ...(c.venue?{venue:{fullName:c.venue.fullName,name:c.venue.name}}:{}),
      competitors:(c.competitors||[]).map(x=>({homeAway:x.homeAway,score:x.score,...(x.shootoutScore!=null?{shootoutScore:x.shootoutScore}:{}),team:x.team?{id:x.team.id,displayName:x.team.displayName,...(x.team.logo?{logo:loc(x.team.logo)}:{})}:{}})),
      details:Array.isArray(c.details)?c.details.filter(d=>d&&d.scoringPlay===true).map(d=>({scoringPlay:true,id:d.id,...(d.team&&d.team.id!=null?{team:{id:d.team.id}}:{})})):c.details
     }]};
   })};
 }
 return {slim:2,day:v.day,boards};
}
if(process.argv[1]&&process.argv[1].endsWith("build-slim-boards.mjs")){
 await fs.mkdir("scoreboards-slim",{recursive:true});
 const files=(await fs.readdir("scoreboards")).filter(f=>/^\d{8}\.json$/.test(f));
 let written=0,bytes=0;let urlMap=null;try{urlMap=JSON.parse(await fs.readFile("logos/mirror-index.json","utf8")).urls}catch{}
 for(const f of files){
  const day=f.slice(0,8);let v;
  try{v=JSON.parse(await fs.readFile("scoreboards/"+f,"utf8"))}catch{continue}
  if(!v||v.day!==day||!v.boards)continue;
  const out=JSON.stringify(slimBoards(v,urlMap))+"\n";
  await fs.writeFile("scoreboards-slim/"+day+".json",out);
  written++;bytes+=out.length;
 }
 console.log("SLIM_BOARDS",written,"files",bytes,"bytes");
}
