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
function googleLink(){const g=button("المتابعة باستخدام Google",()=>perform(g,()=>A.startGoogle()),"linky plain");return g}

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
  const alt=h("div",null,{class:"links alt"});
  if(!isRecover)alt.append(googleLink());
  content.replaceChildren(f,row,alt);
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
  accountView(a);
}
async function boot(){try{await A.finishCallback()}catch{msg("تعذر إكمال رابط الدخول أو الاستعادة. افتحه في نفس التبويب أو اطلب رابطًا جديدًا.",true)}await render()}
window.addEventListener("pageshow",e=>{if(e.persisted)render()});
boot();
