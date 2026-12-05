import * as A from "./session.js";
const $=id=>document.getElementById(id);
const content=$("content"),notice=$("notice"),title=$("title"),stamp=$("stamp"),stampNote=$("stampNote"),ticketNo=$("ticketNo");
const dots=[...document.querySelectorAll("#ticket .dots i")];
let mode="login",step=1,generation=0,draft={email:"",password:""};
const h=(tag,text,attrs={})=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);return n};
function msg(text,bad){notice.textContent=text;notice.className=text?(bad?"notice bad":"notice"):""}
function showDots(n){dots.forEach((d,i)=>d.classList.toggle("on",i<n))}
const STAMP={1:["empty","مكان الختم","STAMP HERE","غير مختوم · صالح لجهاز واحد"],2:["part","تم التحقق","VERIFIED","مختوم · تم التحقق"],3:["full","تم الدخول","ADMITTED","مختوم · تم الدخول"]};
function stampFor(n){const s=STAMP[n];stamp.className="stamp "+s[0];stamp.replaceChildren(h("span",s[1],{class:"sm"}),h("span",n===3?"ADMITTED · "+today:s[2],{class:"ss"}));stampNote.textContent=s[3]}
const pad=n=>String(n).padStart(2,"0"),now=new Date();
const dd=pad(now.getDate()),mm=pad(now.getMonth()+1),yyyy=String(now.getFullYear()),today=dd+"/"+mm+"/"+yyyy;
ticketNo.textContent="KS-"+dd+mm+"-"+yyyy;
const button=(text,fn,cls="linky")=>{const b=h("button",text,{type:"button"});if(cls)b.className=cls;b.addEventListener("click",fn);return b};
function field(label,type,autocomplete,min,id){const wrap=h("label",null,{class:"field"});wrap.append(h("span",label,{class:"lb"}));const i=h("input",null,{type,autocomplete,required:"",...(min?{minlength:String(min)}:{})});if(id)i.id=id;wrap.append(i);return [wrap,i]}
async function perform(b,fn){b.disabled=true;msg("");try{await fn()}catch{msg("تعذر إكمال العملية. تحقق من البيانات والاتصال أو حاول مرة أخرى.",true)}finally{b.disabled=false}}
const G_PATH=[["#EA4335","M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"],["#4285F4","M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"],["#FBBC05","M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"],["#34A853","M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"]];
function googleMark(){const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 48 48");svg.setAttribute("width","18");svg.setAttribute("height","18");svg.setAttribute("aria-hidden","true");svg.setAttribute("focusable","false");for(const [fill,d] of G_PATH){const path=document.createElementNS("http://www.w3.org/2000/svg","path");path.setAttribute("fill",fill);path.setAttribute("d",d);svg.append(path)}return svg}
function googleButton(){const g=h("button",null,{type:"button",class:"cta google"});g.append(googleMark(),h("span","المتابعة باستخدام Google"));g.addEventListener("click",()=>perform(g,()=>A.startGoogle()));return g}

function step1(){
  const isRecover=mode==="recover";
  title.textContent=isRecover?"استعادة كلمة المرور":mode==="signup"?"تذكرة جديدة":"تذكرة دخول";
  showDots(1);stampFor(1);
  const f=h("form"),[lw,email]=field("البريد الإلكتروني","email","email");
  email.value=draft.email||"";email.setAttribute("placeholder","name@example.com");
  const submit=h("button",isRecover?"إرسال رابط الاستعادة":"التالي",{type:"submit",class:"cta"});
  f.append(lw,submit);
  f.addEventListener("submit",e=>{
    e.preventDefault();
    const v=email.value.trim();
    if(!v||!email.checkValidity()){msg("اكتب بريدًا إلكترونيًا صحيحًا.",true);email.focus();return}
    msg("");draft.email=v;
    if(isRecover){perform(submit,async()=>{await A.recover(v);msg("لو البريد مسجل، هيتم إرسال رابط الاستعادة. افتحه في نفس تبويب المتصفح الذي طلبت منه الاستعادة.")});return}
    step=2;render();
  });
  const row=h("div",null,{class:"links"});
  if(isRecover)row.append(button("رجوع لتسجيل الدخول",()=>{mode="login";step=1;msg("");render()}));
  else if(mode==="signup")row.append(button("عندك حساب؟ سجّل دخولك",()=>{mode="login";step=1;msg("");render()}));
  else{row.append(button("مش عندك حساب؟ اعمل واحد",()=>{mode="signup";step=1;draft={email:draft.email};msg("");render()}));row.append(button("نسيت كلمة المرور؟",()=>{mode="recover";step=1;msg("");render()},"linky plain"))}
  if(isRecover)content.replaceChildren(f,row);
  else content.replaceChildren(f,googleButton(),row);
}

function step2(){
  title.textContent=mode==="signup"?"تذكرة جديدة":"تذكرة دخول";
  showDots(2);stampFor(2);
  const f=h("form");
  const who=h("p",null,{class:"who"});
  who.append(document.createTextNode("الحساب "),h("bdi",draft.email),button("تغيير",()=>{step=1;msg("");render()},"linky"));
  const [lw,pw]=field("كلمة المرور","password",mode==="signup"?"new-password":"current-password",mode==="signup"?8:undefined,"password");
  const submit=h("button",mode==="signup"?"التالي":"دخول",{type:"submit",class:"cta"});
  f.append(who,lw,submit);
  f.addEventListener("submit",e=>{
    e.preventDefault();
    if(mode==="signup"){
      if(pw.value.length<8){msg("كلمة المرور 8 حروف على الأقل.",true);pw.focus();return}
      msg("");draft.password=pw.value;step=3;render();return;
    }
    perform(submit,async()=>{await A.passwordSignIn(draft.email,pw.value);pw.value="";draft.password="";await render()});
  });
  const row=h("div",null,{class:"links"});
  const eye=button("إظهار كلمة المرور",()=>{const hidden=pw.type==="password";pw.type=hidden?"text":"password";eye.textContent=hidden?"إخفاء كلمة المرور":"إظهار كلمة المرور";pw.focus()},"linky plain");
  row.append(eye);
  if(mode!=="signup")row.append(button("نسيت كلمة المرور؟",()=>{mode="recover";step=1;msg("");render()}));
  content.replaceChildren(f,row);
}

function step3(){
  title.textContent="تذكرة جديدة";showDots(3);stampFor(2);
  const f=h("form"),[lw,name]=field("الاسم الظاهر","text","nickname",2,"displayName");
  name.maxLength=40;
  const submit=h("button","إنشاء الحساب",{type:"submit",class:"cta"});
  f.append(lw,submit);
  f.addEventListener("submit",e=>{
    e.preventDefault();
    const n=name.value.trim();
    if(n.length<2||n.includes("@")||/[\x00-\x1f\x7f]/.test(n)){msg("اكتب اسمًا صحيحًا من حرفين إلى 40 حرفًا.",true);name.focus();return}
    msg("");
    perform(submit,async()=>{
      const ok=await A.register(draft.email,draft.password,n);
      draft.password="";
      if(!ok){mode="login";step=1;await render();msg("راجع بريدك لتأكيد الحساب، وبعد التأكيد يمكنك تسجيل الدخول.");return}
      await render();
    });
  });
  const row=h("div",null,{class:"links"});
  row.append(button("رجوع لكلمة المرور",()=>{step=2;msg("");render()}));
  content.replaceChildren(f,row);
}

function resetView(){
  title.textContent="تعيين كلمة مرور جديدة";showDots(3);stampFor(2);
  const f=h("form");
  const [l1,i1]=field("كلمة المرور الجديدة","password","new-password",8);
  const [l2,i2]=field("تأكيد كلمة المرور","password","new-password",8);
  const b=h("button","حفظ كلمة المرور",{type:"submit",class:"cta"});
  f.append(l1,l2,b);
  f.addEventListener("submit",e=>{
    e.preventDefault();
    if(i1.value!==i2.value){msg("كلمتا المرور غير متطابقتين.",true);return}
    perform(b,async()=>{await A.changePassword(i1.value);mode="login";step=1;draft={};await render();msg("تم حفظ كلمة المرور. سجّل دخولك من جديد.")});
  });
  content.replaceChildren(f);
}

function accountView(a){
  mode="login";step=3;title.textContent="حسابي";showDots(3);stampFor(3);
  const name=a.profile?.display_name||"مشجع كورهسطين";
  const box=h("div",null,{class:"profile"});
  box.append(h("span","✓",{class:"ok"}),h("h2","ادخل يا بطل.",{class:"welcome"}));
  const who=h("div",null,{class:"whoami"});
  who.append(h("span",name.slice(0,1),{class:"avatar"}),h("strong",name));
  box.append(who,h("span",a.user.email||"",{class:"muted"}),h("span",a.user.emailConfirmed?"البريد مؤكد":"البريد غير مؤكد",{class:"muted"}));
  if(!a.profile)box.append(h("p","الملف الشخصي غير متاح حاليًا.",{class:"muted"}));
  else{
    if(Number.isInteger(a.profile.xp)&&a.profile.xp>=0)box.append(h("p",a.profile.xp.toLocaleString("ar-EG")+" XP",{class:"xp"}));
    const f=h("form",null,{class:"rename"}),[lw,i]=field("تعديل الاسم الظاهر","text","nickname",2,"displayName");
    i.value=name;
    const b=h("button","حفظ الاسم",{type:"submit",class:"linkbtn secondary"});
    f.append(lw,b);
    f.addEventListener("submit",e=>{e.preventDefault();perform(b,async()=>{await A.rename(i.value.trim());await render();msg("تم حفظ الاسم.")})});
    box.append(f);
  }
  const actions=h("div",null,{class:"actions"});
  if(a.profile?.role==="admin")actions.append(h("a","لوحة الإدارة",{href:"../admin/",class:"linkbtn"}));
  actions.append(h("a","العودة للمباريات",{href:"../",class:"linkbtn secondary"}));
  const out=h("button","تسجيل الخروج",{type:"button",class:"linkbtn danger"});
  out.addEventListener("click",()=>perform(out,async()=>{const ok=await A.logout();mode="login";step=1;draft={};await render();msg(ok?"تم تسجيل الخروج.":"انتهت الجلسة على الجهاز، وتعذر تأكيد إنهائها على السيرفر.")}));
  actions.append(out);
  box.append(actions);
  content.replaceChildren(box);
}

function renderAuth(){if(step===1)step1();else if(step===2)step2();else step3()}
async function render(){
  const gen=++generation;
  if(A.readSession()?.recovery){resetView();return}
  if(!A.readSession()){renderAuth();return}
  let a;
  try{a=await A.account()}catch{if(gen!==generation)return;renderAuth();msg("تعذر التحقق من الحساب. حاول تسجيل الدخول مجددًا.",true);return}
  if(gen!==generation)return;
  if(!a){renderAuth();return}
  const back=returnTarget();if(back){location.replace(back);return}
  accountView(a);
}
const NEXT="ks_after_login_v1";
try{if(new URLSearchParams(location.search).get("next")==="predict")sessionStorage.setItem(NEXT,JSON.stringify({to:"predict",at:Date.now()}))}catch{}
function returnTarget(){try{const v=JSON.parse(sessionStorage.getItem(NEXT)||"null");sessionStorage.removeItem(NEXT);return v&&v.to==="predict"&&Date.now()-v.at<3600000?"../#/predict":null}catch{return null}}
async function boot(){try{await A.finishCallback()}catch{msg("تعذر إكمال رابط الدخول أو الاستعادة. افتحه في نفس التبويب أو اطلب رابطًا جديدًا.",true)}await render()}
window.addEventListener("pageshow",e=>{if(e.persisted)render()});
boot();
