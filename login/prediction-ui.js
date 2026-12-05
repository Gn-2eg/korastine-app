import {activeToken,loadAccountPredictions,submitPick,isOpen,loadLeaderboard} from "./prediction-account.js";
const AR=["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
const ar=n=>String(n).replace(/\d/g,d=>AR[+d]);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const button=(text,fn,cls="pd-btn")=>{const n=el("button",cls,text);n.type="button";n.addEventListener("click",fn);return n};
const link=(text,href)=>{const a=el("a","pd-link",text);a.href=href;return a};
const sign=(h,a)=>h>a?"1":h<a?"2":"X";
const O2S={home:"1",away:"2",draw:"X"},S2O={"1":"home","2":"away",X:"draw"};
const live=()=>window.KS_LIVE||null;
const compName=id=>live()?.COMPS?.find(c=>c.id===id)?.name||"";
const hhmm=ts=>{try{return new Date(ts).toLocaleTimeString("ar-EG",{hour:"numeric",minute:"2-digit"})}catch{return ""}};
const validScore=n=>Number.isInteger(n)&&n>=0;
function small(src){
 if(!src)return null;
 const mm=/^https:\/\/a\.espncdn\.com(\/i\/(?:team|league)logos\/[^?]+?\.png)$/.exec(src);
 if(mm)src="https://a.espncdn.com/combiner/i?img="+mm[1]+"&w=72&h=72";
 const i=el("img","pd-logo");i.src=src;i.alt="";i.loading="lazy";i.decoding="async";
 i.addEventListener("error",()=>{if(i.parentNode)i.parentNode.removeChild(i)});
 return i;
}
let root=null,off=0,epoch=0,notice="",busy=false,dirty=false,timer=0,lastSig="";
const current=(token,gen)=>root&&location.hash==="#/predict"&&token===activeToken()&&gen===epoch;
const dayDate=o=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+o);return d};
function message(text){root.replaceChildren(el("div","pd-join",text),link("حسابي","./login/"))}

// Join an account fixture to the display match (names, crests, live score) by the id inside fixture_key.
function joinMatches(fixtures,matches){
 const by=new Map();
 for(const m of matches||[]){const id=m.sourceId!=null?m.sourceId:m.eid;if(id!=null&&String(id)!=="")by.set(m.comp+"|"+String(id),m)}
 return f=>{const p=f.fixture_key.split(":");return by.get(p[1]+"|"+p[2])||null};
}
function view(f,m){
 const L=live();let hl=m?.homeLogo||null,al=m?.awayLogo||null;
 if(!m&&L?.teamLogoIn){try{hl=L.teamLogoIn(f.competition,f.home_name)||null;al=L.teamLogoIn(f.competition,f.away_name)||null}catch{}}
 if(L&&hl===L.UNKNOWN_LOGO)hl=null;if(L&&al===L.UNKNOWN_LOGO)al=null;
 let hs=null,as=null;
 if(f.status==="final"){hs=f.home_goals;as=f.away_goals}else if(m&&validScore(m.hs)&&validScore(m.as)){hs=m.hs;as=m.as}
 return {home:m?.home||f.home_name,away:m?.away||f.away_name,homeLogo:hl,awayLogo:al,hs,as};
}
const pickText=(p,v)=>{
 const o=O2S[p.outcome];let s=o==="1"?"فوز "+v.home:o==="2"?"فوز "+v.away:"تعادل";
 if(p.home_score!==null&&p.home_score!==undefined)s+=" ("+ar(p.home_score)+" - "+ar(p.away_score)+")";
 return s;
};
function tile2(name,logo,cls){
 const t=el("div","pdc-tile "+(cls||"")),box=el("div","pdc-logobox"),lg=small(logo);if(lg)box.appendChild(lg);
 t.appendChild(box);t.appendChild(el("div","pdc-name",name));return t;
}
function card(f,pick,m,ctx){
 const v=view(f,m),open=isOpen(f),editing=ctx.editing.has(f.fixture_key);
 const c=el("article","pdc"+(f.status==="live"?" live":f.status==="final"?" ft":""));
 const head=el("div","pdc-head");head.appendChild(el("span","pdc-comp",compName(f.competition)));
 const tm=el("span","pdc-time");tm.appendChild(el("i","pdc-clock"));
 tm.appendChild(el("span",null,f.status==="live"?"مباشر":f.status==="final"?"انتهت":f.status==="closed"?"مقفولة":hhmm(f.kickoff)));
 head.appendChild(tm);c.appendChild(head);
 if(!open){
  const rb=el("div","pdc-body closed"),mid=el("div","pdc-mid");
  mid.appendChild(el("div","pdc-vs",v.hs!==null&&v.as!==null?ar(v.hs)+" - "+ar(v.as):"VS"));
  rb.appendChild(tile2(v.home,v.homeLogo));rb.appendChild(mid);rb.appendChild(tile2(v.away,v.awayLogo,"away"));c.appendChild(rb);
  const foot=el("div","pdc-foot");
  if(pick){
   foot.appendChild(el("span",null,"توقعك: "+pickText(pick,v)));
   if(pick.settled_at){const pt=pick.points;foot.appendChild(el("b","pd-res "+(pt===3?"x":pt===1?"ok":"no"),pt?"+"+ar(pt)+(pt===3?" بالظبط":" نتيجة صح"):"غلط"))}
   else foot.appendChild(el("span","pd-muted",f.status==="live"?"لسه بيتلعب":f.status==="final"?"في انتظار التسوية":"في انتظار النتيجة"));
  }else if(f.status==="upcoming")foot.appendChild(el("span","pd-muted","التوقع غير متاح مؤقتًا لحين تحديث البيانات."));
  else foot.appendChild(el("span","pd-muted",f.status==="closed"?"التوقعات مقفولة.":"ما توقعتش الماتش ده."));
  c.appendChild(foot);return c;
 }
 if(pick&&!editing){
  const f2=el("div","pdc-foot");f2.appendChild(el("span",null,"توقعك: "+pickText(pick,v)));
  f2.appendChild(button("عدّل",()=>{ctx.editing.add(f.fixture_key);ctx.redraw()},"pd-link"));c.appendChild(f2);return c;
 }
 const st={o:pick?O2S[pick.outcome]:null,h:pick&&pick.home_score!=null?+pick.home_score:null,a:pick&&pick.away_score!=null?+pick.away_score:null};
 const body=el("div","pdc-body");
 function tile(name,logo,code){
  const t=el("button","pdc-tile");t.type="button";
  const box=el("div","pdc-logobox"),lg=small(logo);if(lg)box.appendChild(lg);
  t.appendChild(box);t.appendChild(el("div","pdc-name",name));
  const lab=el("div","pdc-lab","فوز");t.appendChild(lab);
  t.addEventListener("click",()=>{dirty=true;st.o=code;if(st.h!=null&&st.a!=null&&sign(st.h,st.a)!==code){st.h=null;st.a=null}mark()});
  return {el:t,lab};
 }
 const homeT=tile(v.home,v.homeLogo,"1"),awayT=tile(v.away,v.awayLogo,"2");
 const mid=el("div","pdc-mid");mid.appendChild(el("div","pdc-vs","VS"));
 const draw=el("button","pdc-draw","تعادل");draw.type="button";
 draw.addEventListener("click",()=>{dirty=true;st.o="X";st.h=null;st.a=null;mark()});
 mid.appendChild(draw);body.appendChild(homeT.el);body.appendChild(mid);body.appendChild(awayT.el);c.appendChild(body);
 const srow=el("div","pdc-scorerow"),slab=el("span","pdc-scorelab");
 slab.appendChild(el("i","pdc-target"));slab.appendChild(el("span",null,"توقع النتيجة الدقيقة"));srow.appendChild(slab);
 const steps=el("div","pdc-steps"),labels={};
 function stepper(code,val,name){
  const g=el("div","pdc-step"),mi=el("button","pdc-sbtn","−");mi.type="button";mi.setAttribute("aria-label","أنقص "+name);
  const vv=el("b","pdc-val",ar(val==null?0:val));labels[code]=vv;
  const pl=el("button","pdc-sbtn","+");pl.type="button";pl.setAttribute("aria-label","زوّد "+name);
  function set(d){
   if(st.h==null&&st.a==null&&d<0)return;dirty=true;if(st.h==null)st.h=0;if(st.a==null)st.a=0;
   const cur=code==="h"?st.h:st.a,nv=Math.max(0,Math.min(20,cur+d));
   if(code==="h")st.h=nv;else st.a=nv;st.o=sign(st.h,st.a);mark();
  }
  mi.addEventListener("click",()=>set(-1));pl.addEventListener("click",()=>set(1));
  g.appendChild(mi);g.appendChild(vv);g.appendChild(pl);return g;
 }
 steps.appendChild(stepper("h",st.h,v.home));steps.appendChild(el("span","pdc-colon",":"));steps.appendChild(stepper("a",st.a,v.away));
 srow.appendChild(steps);c.appendChild(srow);
 const sv=el("button","pdc-btn","ثبّت توقعي");sv.type="button";
 const status=el("p","pd-note");status.hidden=true;
 function mark(){
  homeT.el.classList.toggle("on",st.o==="1");awayT.el.classList.toggle("on",st.o==="2");draw.classList.toggle("on",st.o==="X");
  homeT.lab.textContent=st.o==="1"?"اختيارك ✓":"فوز";awayT.lab.textContent=st.o==="2"?"اختيارك ✓":"فوز";
  labels.h.textContent=ar(st.h==null?0:st.h);labels.a.textContent=ar(st.a==null?0:st.a);sv.disabled=!st.o||busy;
 }
 sv.addEventListener("click",async()=>{
  if(busy||!current(ctx.token,ctx.gen)||!st.o)return;
  if(!isOpen(f)){status.textContent="التوقع غير متاح حاليًا. حدّث الصفحة.";status.hidden=false;return}
  const one=st.h!=null&&st.a!=null,h=one?Math.max(0,Math.min(20,Math.floor(st.h))):null,a=one?Math.max(0,Math.min(20,Math.floor(st.a))):null;
  busy=true;sv.disabled=true;status.textContent="بنحفظ توقعك…";status.hidden=false;
  try{await submitPick(f.fixture_key,S2O[one?sign(h,a):st.o],h,a,ctx.token);dirty=false;ctx.editing.delete(f.fixture_key);if(current(ctx.token,ctx.gen)){notice="تم حفظ توقعك على السيرفر.";busy=false;await load()}}
  catch{if(current(ctx.token,ctx.gen)){status.textContent="تعذر حفظ التوقع. ربما بدأت المباراة أو انتهت الجلسة. حدّث الصفحة.";status.hidden=false}}
  finally{busy=false;if(sv.isConnected)mark()}
 });
 mark();c.appendChild(sv);c.appendChild(status);return c;
}
const editingSet=new Set();
function draw(data,matches,token,gen){
 if(!current(token,gen))return;
 const keep=window.pageYOffset;
 root.replaceChildren();dirty=false;
 const picks=data.picks,done=picks.filter(x=>x.settled_at);
 const p=el("div","pd-profile"),top=el("div","pd-ptop");
 top.append(el("b","pd-pname",data.profile.display_name||"مشجع كورهسطين"),link("حسابي","./login/"));p.append(top);
 const row=el("div","pd-stats");
 for(const [val,label] of [[data.profile.xp,"XP"],[picks.length,"توقع"],[done.filter(x=>x.points>0).length,"نتيجة صح"],[done.filter(x=>x.points===3).length,"نتيجة بالظبط"]]){const c=el("div","pd-stat");c.append(el("b",null,ar(val)),el("span",null,label));row.append(c)}
 p.append(row);root.append(p);
 const strip=el("div","pd-days");
 for(const [label,d] of [["اليوم",0],["بكرة",1]])strip.append(button(label,()=>{if(busy)return;off=d;notice="";editingSet.clear();load()},"pd-day"+(off===d?" on":"")));
 root.append(strip);
 root.append(el("p","pd-rule","اختار الفائز أو اكتب النتيجة بالظبط. توقع النتيجة الصح = ١ نقطة، والنتيجة بالظبط = ٣ نقط. التوقع بيتقفل مع صافرة البداية."));
 if(notice)root.append(el("p","pd-note",notice));
 const list=el("div","pd-list"),byKey=new Map(picks.map(x=>[x.fixture_key,x])),find=joinMatches(data.fixtures,matches);root.append(list);
 const ctx={editing:editingSet,token,gen,redraw:()=>draw(data,matches,token,gen)};
 for(const f of data.fixtures)list.append(card(f,byKey.get(f.fixture_key),find(f),ctx));
 if(!data.fixtures.length)list.append(el("p","pd-empty","مفيش ماتشات في اليوم ده."));
 const board=el("div","pd-board"),rows=el("div"),heading=el("h3",null,"المتصدرين");board.append(heading,rows);root.append(board);
 async function refreshBoard(){
  rows.replaceChildren(el("p","pd-note","بنحمّل ترتيب المتصدرين…"));
  try{const lb=await loadLeaderboard(token);if(!current(token,gen))return;rows.replaceChildren();
   if(!lb.top.length)rows.append(el("p","pd-note","الترتيب هيبدأ بعد احتساب أول توقع مؤكد."));
   const add=r=>{const item=el("div","pd-lb-row"+(r.me?" me":""));item.append(el("span","pd-rank",ar(r.rank)),el("span","pd-lb-name",r.name+(r.me?" (انت)":"")),el("b",null,ar(r.xp)+" XP"));rows.append(item)};
   lb.top.forEach(add);if(lb.me&&!lb.top.some(r=>r.me))add(lb.me);
   if(lb.top.length)rows.append(el("p","pd-note",ar(lb.total)+" مشارك • ترتيب حسب النقاط المعتمدة."));
   if(!lb.me)rows.append(el("p","pd-note","اسمك الظاهر لازم يكون مؤكد، ويكون عندك توقع تم احتسابه عشان تظهر في الترتيب."));
  }catch{if(current(token,gen))rows.replaceChildren(el("p","pd-note","تعذر تحميل ترتيب المتصدرين."),button("إعادة تحميل الترتيب",refreshBoard,"pd-link"))}
 }
 refreshBoard();
 window.scrollTo(0,keep);
}
const sigOf=(d)=>d.fixtures.map(f=>f.fixture_key+f.status+f.home_goals+f.away_goals+isOpen(f)).join(",")+"|"+d.picks.map(p=>p.fixture_key+p.outcome+p.home_score+p.away_score+p.points+p.settled_at).join(",")+"|"+d.profile.xp;
async function load(quiet){
 const gen=quiet?epoch:++epoch,token=activeToken();
 if(!token){message("انتهت جلسة الحساب. سجّل الدخول من جديد.");return}
 if(!quiet)root.replaceChildren(el("p","pd-empty","بنحمّل توقعات حسابك…"));
 try{
  const L=live(),[data,day]=await Promise.all([loadAccountPredictions(off,token),L&&L.loadDay?L.loadDay(dayDate(off),false).catch(()=>null):Promise.resolve(null)]);
  if(!current(token,gen))return;
  const sig=sigOf(data)+"|"+(day?day.matches.map(m=>m.status+m.hs+m.as).join(","):"");
  if(quiet&&(sig===lastSig||dirty||busy))return;
  lastSig=sig;draw(data,day?day.matches:[],token,quiet?++epoch:gen);
 }catch{if(!quiet&&current(token,gen))root.replaceChildren(el("p","pd-empty","تعذر تحميل توقعات الحساب. لم يتم تغيير بياناتك."),button("إعادة المحاولة",()=>load()),link("حسابي","./login/"))}
}
export function mount(node){root=node;off=0;notice="";dirty=false;lastSig="";editingSet.clear();clearInterval(timer);timer=setInterval(()=>{if(root&&location.hash==="#/predict"&&!document.hidden)load(true)},30000);load()}
export function unmount(){epoch++;root=null;clearInterval(timer)}
