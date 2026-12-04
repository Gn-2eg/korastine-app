import {activeToken,loadAccountPredictions,submitPick,isOpen,loadLeaderboard} from "./prediction-account.js";
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const button=(text,fn,cls="pd-btn")=>{const n=el("button",cls,text);n.type="button";n.addEventListener("click",fn);return n};
const ar=n=>Number(n).toLocaleString("ar-EG");
const comp=id=>window.KS_LIVE?.COMPS?.find(c=>c.id===id)?.name||id;
const sign=(h,a)=>h>a?"home":h<a?"away":"draw";
const outcome=(p,f)=>p.outcome==="home"?"فوز "+f.home_name:p.outcome==="away"?"فوز "+f.away_name:"تعادل";
let root=null,off=0,epoch=0,notice="",busy=false;
function current(token,gen){return root&&location.hash==="#/predict"&&token===activeToken()&&gen===epoch}
function link(text,href){const a=el("a","pd-link",text);a.href=href;return a}
function message(text){root.replaceChildren(el("div","pd-join",text),link("حسابي","./login/"))}
function draw(data,token,gen){
 if(!current(token,gen))return;
 root.replaceChildren();
 const p=el("div","pd-profile"),top=el("div","pd-ptop");
 top.append(el("b","pd-pname",data.profile.display_name||"مشجع كورهسطين"),link("حسابي","./login/"));
 p.append(top);const s=el("div","pd-stats");
 for(const [v,label] of [[data.profile.xp,"XP"],[data.picks.length,"توقع"],[data.picks.filter(x=>x.settled_at).length,"تم حسابه"]]){const c=el("div","pd-stat");c.append(el("b",null,ar(v)),el("span",null,label));s.append(c)}p.append(s);root.append(p);
 const strip=el("div","pd-days");
 for(const [label,d] of [["أمس",-1],["اليوم",0],["بكرة",1]])strip.append(button(label,()=>{if(!busy){off=d;notice="";load()}},"pd-day"+(off===d?" on":"")));
 strip.append(button("تحديث",()=>{if(!busy)load()},"pd-day"));root.append(strip);
 root.append(el("p","pd-rule","توقع الفائز أو النتيجة الدقيقة: نقطة للتوقع الصحيح و٣ للنتيجة الدقيقة. التوقعات والنقاط محفوظة في حسابك. المباريات غير المؤكدة لا تُفتح للتوقع."));
 if(notice)root.append(el("p","pd-note",notice));
 const list=el("div","pd-list"),byKey=new Map(data.picks.map(x=>[x.fixture_key,x]));root.append(list);
 for(const f of data.fixtures){
  const pick=byKey.get(f.fixture_key),c=el("article","pdc"+(f.status==="live"?" live":f.status==="final"?" ft":"")),head=el("div","pdc-head");
  head.append(el("span","pdc-comp",comp(f.competition)),el("span","pdc-time",f.status==="final"?"انتهت":f.status==="live"?"مباشر":new Date(f.kickoff).toLocaleTimeString("ar-EG",{hour:"numeric",minute:"2-digit"})));c.append(head);
  const body=el("div","pdc-body");body.append(el("span","pdc-name",f.home_name),el("b","pdc-vs",f.status==="final"?ar(f.home_goals)+" - "+ar(f.away_goals):"VS"),el("span","pdc-name",f.away_name));c.append(body);
  if(pick)c.append(el("p","pd-note","توقعك: "+outcome(pick,f)+(pick.home_score!==null?" ("+ar(pick.home_score)+" - "+ar(pick.away_score)+")":"")+(pick.settled_at?" · "+ar(pick.points)+" نقطة":" · في انتظار التسوية")));
  if(isOpen(f)){
   let selected=pick?.outcome||null;const controls=el("div","pdc-body"),score=el("div","pdc-scorerow"),h=el("input","pd-name"),a=el("input","pd-name");
   for(const [input,label,value] of [[h,"أهداف "+f.home_name,pick?.home_score],[a,"أهداف "+f.away_name,pick?.away_score]]){input.type="number";input.min="0";input.max="20";input.step="1";input.inputMode="numeric";input.placeholder="–";input.setAttribute("aria-label",label);input.style.width="65px";if(value!=null)input.value=String(value)}
   const picks=[["home",f.home_name],["draw","تعادل"],["away",f.away_name]].map(([v,label])=>[v,button(label,()=>{selected=v;h.value=a.value="";mark()},"pdc-draw")]);
   picks.forEach(([,b])=>controls.append(b));score.append(h,el("span",null,":"),a);
   function mark(){for(const [v,b] of picks)b.classList.toggle("on",v===selected)}
   for(const input of [h,a])input.addEventListener("input",()=>{if(h.value!==""&&a.value!=="")selected=sign(Number(h.value),Number(a.value));mark()});mark();
   const status=el("p","pd-note");
   const save=button("ثبّت توقعي",async()=>{
    if(busy||!current(token,gen))return;
    if(!isOpen(f)){status.textContent="التوقع غير متاح حاليًا. حدّث القائمة.";return}
    const both=h.value!==""&&a.value!=="",none=h.value===""&&a.value==="";
    if(!selected||(!both&&!none)){status.textContent="اختار الفائز أو اكتب الرقمين.";return}
    busy=true;save.disabled=true;status.textContent="بنحفظ توقعك…";
    try{await submitPick(f.fixture_key,selected,both?Number(h.value):null,both?Number(a.value):null,token);if(current(token,gen)){notice="تم حفظ توقعك على السيرفر.";await load()}}catch{if(current(token,gen))status.textContent="تعذر حفظ التوقع. ربما بدأت المباراة أو انتهت الجلسة. حدّث القائمة."}finally{busy=false;save.disabled=false}
   },"pdc-btn");
   c.append(controls,score,save,status);
  }else c.append(el("p","pd-note",f.status==="upcoming"?"التوقع غير متاح مؤقتًا لحين تحديث البيانات.":"التوقعات مقفولة."));
  list.append(c);
 }
 if(!data.fixtures.length)list.append(el("p","pd-empty","لا توجد مباريات معتمدة للتوقع في اليوم ده حاليًا."));
 const board=el("div","pd-board"),rows=el("div"),heading=el("h3",null,"ترتيب المتصدرين");
 board.append(heading,rows);root.append(board);
 async function refreshBoard(){
  rows.replaceChildren(el("p","pd-note","بنحمّل ترتيب المتصدرين…"));
  try{const data=await loadLeaderboard(token);if(!current(token,gen))return;rows.replaceChildren();
   if(!data.top.length)rows.append(el("p","pd-note","الترتيب هيبدأ بعد احتساب أول توقع مؤكد."));
   function row(r){const item=el("div","pd-lb-row"+(r.me?" me":""));item.append(el("span","pd-rank",ar(r.rank)),el("span","pd-lb-name",r.name+(r.me?" (انت)":"")),el("b",null,ar(r.xp)+" XP"));rows.append(item)}
   data.top.forEach(row);if(data.me&&!data.top.some(r=>r.me))row(data.me);
   if(data.top.length)rows.append(el("p","pd-note",ar(data.total)+" مشارك • ترتيب حسب النقاط المعتمدة."));
   if(!data.me)rows.append(el("p","pd-note","اسمك الظاهر لازم يكون مؤكد، ويكون عندك توقع تم احتسابه عشان تظهر في الترتيب."));
  }catch{if(current(token,gen))rows.replaceChildren(el("p","pd-note","تعذر تحميل ترتيب المتصدرين."),button("إعادة تحميل الترتيب",refreshBoard,"pd-link"))}
 }
 refreshBoard();
 root.append(el("p","pd-note","التوقعات المحلية القديمة محفوظة على الجهاز ولا تُضاف إلى نقاط الحساب."));
}
async function load(){const gen=++epoch,token=activeToken();if(!token){message("انتهت جلسة الحساب. سجّل الدخول من جديد.");return}root.replaceChildren(el("p","pd-empty","بنحمّل توقعات حسابك…"));try{const data=await loadAccountPredictions(off,token);draw(data,token,gen)}catch{if(current(token,gen))root.replaceChildren(el("p","pd-empty","تعذر تحميل توقعات الحساب. لم يتم تغيير بياناتك."),button("إعادة المحاولة",()=>load()),link("حسابي","./login/"))}}
export function mount(node){root=node;off=0;notice="";load()}
export function unmount(){epoch++;root=null}
