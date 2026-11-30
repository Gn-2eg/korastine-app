import fs from "node:fs/promises";
const leagues=["uefa.champions","eng.1","ksa.1","ksa.kings.cup","esp.1","ita.1","ger.1","fra.1","uefa.europa","uefa.europa.conf","caf.champions","caf.confed","afc.champions","fifa.world","fifa.worldq.caf","fifa.worldq.uefa","fifa.worldq.afc","fifa.worldq.conmebol","caf.nations","uefa.euro","conmebol.america","afc.asian.cup","uefa.nations","fifa.friendly","eng.fa","eng.league_cup","esp.copa_del_rey","ita.coppa_italia","usa.1"];
const initial=process.env.KS_INITIAL==="1",now=new Date(),days=[];
for(let offset=initial?-7:-2;offset<=(initial?3:2);offset++){const d=new Date(now);d.setUTCDate(d.getUTCDate()+offset);days.push(d.toISOString().slice(0,10).replaceAll("-",""))}
await fs.mkdir("scoreboards",{recursive:true});
let errors=0,ok=0;
for(const day of days){
 const path="scoreboards/"+day+".json";let prior;
 try{prior=JSON.parse(await fs.readFile(path,"utf8"))}catch{}
 const boards=prior?.day===day&&prior.boards?prior.boards:{};
 let index=0;
 await Promise.all(Array.from({length:6},async()=>{while(index<leagues.length){const league=leagues[index++];try{
 const response=await fetch("https://site.api.espn.com/apis/site/v2/sports/soccer/"+league+"/scoreboard?dates="+day,{signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error("HTTP "+response.status);const v=await response.json();if(!Array.isArray(v.events))throw Error("invalid response");
 const events=v.events.map(e=>({id:e.id,date:e.date,status:e.status,ifNecessary:e.ifNecessary,competitions:(e.competitions||[]).slice(0,1).map(c=>({competitors:c.competitors,details:c.details,venue:c.venue,ifNecessary:c.ifNecessary}))}));
 boards[league]={at:Date.now(),events,leagues:(v.leagues||[]).slice(0,1).map(l=>({logos:l.logos}))};ok++;
 }catch(e){errors++;console.log("SOURCE_SKIP",day,league,e.message)}}}));
 if(Object.keys(boards).length)await fs.writeFile(path,JSON.stringify({day,boards})+"\n");
 console.log("DAY_SNAPSHOT",day,Object.keys(boards).length,Object.values(boards).reduce((n,b)=>n+b.events.length,0));
}
console.log("SNAPSHOT_REFRESH",JSON.stringify({ok,errors}));if(!ok)process.exitCode=1;
