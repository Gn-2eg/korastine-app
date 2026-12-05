import * as api from "./api.js";
import {h,card,kpi,table,note} from "./ui.js";
import {L,t} from "./i18n.js";
const format=v=>v?new Date(v).toLocaleString("en-GB",{timeZone:"Africa/Cairo"}):"—";
export function loginPanel(onChange,notice){
 if(api.isConnected()){
 const logout=h("button",{type:"button",class:"btn",text:t(L("إنهاء جلسة الإدارة","End admin session"))});
 logout.addEventListener("click",async()=>{logout.disabled=true;await api.signOut();onChange()});
 return card({title:L("جلسة الإدارة متصلة","Admin session connected"),body:[logout]});}
 const email=h("input",{type:"email",autocomplete:"username",required:true,placeholder:"Email"}),password=h("input",{type:"password",autocomplete:"current-password",required:true,placeholder:t(L("كلمة المرور","Password"))}),message=h("p",{role:"status"});
 const google=h("button",{type:"button",class:"btn",text:t(L("الدخول باستخدام Google","Continue with Google"))});
 google.addEventListener("click",async()=>{google.disabled=true;try{await api.startGoogle()}catch{message.textContent=t(L("تعذر بدء دخول Google","Could not start Google sign-in"));google.disabled=false}});
 if(notice)message.textContent=t(notice);
 const submit=h("button",{type:"submit",class:"btn",text:t(L("دخول المشرف","Admin sign in"))});
 const form=h("form",{class:"form-grid"},email,password,submit,message);
 form.addEventListener("submit",async e=>{e.preventDefault();submit.disabled=true;message.textContent=t(L("جار التحقق","Verifying"));try{await api.signIn(email.value,password.value);password.value="";onChange()}catch{password.value="";message.textContent=t(L("تعذر الدخول أو الحساب ليس مشرفًا","Sign-in failed or account is not an admin"));submit.disabled=false}});
 return card({title:L("دخول الإدارة بالبريد","Admin email sign-in"),desc:L("جلسة مؤقتة في تبويب المتصفح. لا تُحفظ كلمة المرور.","Temporary browser-tab session. Password is not stored."),body:[h("a",{href:"../login/",class:"btn",text:t(L("فتح صفحة الحساب الموحدة","Open unified account page"))}),google,form]});
}
export async function livePanels(id){
 if(!api.isConnected())return [];
 const refresh=h("button",{type:"button",class:"btn",text:t(L("تحديث البيانات الحقيقية","Refresh live data"))});
 refresh.addEventListener("click",()=>window.dispatchEvent(new Event("admin:refresh")));
 if(id==="guardian360"||id==="dashboard"){
 const [s,i,c]=await Promise.all([api.request("guardian.status"),api.request("guardian.incidents"),api.request("guardian.coverage")]);
 return [card({title:L("بيانات Guardian الفعلية","Verified Guardian data"),desc:L("آخر تقرير محفوظ؛ ليس فحصًا لحظيًا لكل الخدمات","Last persisted report, not a real-time check of every service"),body:[
 note({tone:s.stale?"gold":"green",text:L("آخر فحص: "+format(s.lastScan)+" · حالة الاستلام: "+s.heartbeat,"Last scan: "+format(s.lastScan)+" · receipt state: "+s.heartbeat)}),
 ...(id==="guardian360"?[note({tone:s.operational?.watchdog?.state==="healthy"?"green":"gold",text:L("المراقب المستقل: "+(s.operational?.watchdog?.state||"غير متاح")+" · آخر نجاح: "+format(s.operational?.watchdog?.lastSuccess),"Independent watchdog: "+(s.operational?.watchdog?.state||"unavailable")+" · last success: "+format(s.operational?.watchdog?.lastSuccess))}),note({tone:s.operational?.scan?.state==="healthy"?"green":"gold",text:L("استلام تقارير الفحص: "+(s.operational?.scan?.state||"غير متاح"),"Scan receipt: "+(s.operational?.scan?.state||"unavailable"))}),note({tone:s.operational?.predictions?.state==="healthy"?"green":"gold",text:L("حداثة التوقعات: "+(s.operational?.predictions?.state||"غير متاح"),"Prediction freshness: "+(s.operational?.predictions?.state||"unavailable"))}),h("div",{class:"grid g-3"},[kpi({label:L("متاح للتوقع","Open, fresh"),value:s.operational?.predictions?.openFresh}),kpi({label:L("مغلق لقدم البيانات","Stale upcoming"),value:s.operational?.predictions?.openStale}),kpi({label:L("آخر رصد","Last observation"),value:s.operational?.predictions?.lastObservation?format(s.operational.predictions.lastObservation):null})])]:[]),
 h("div",{class:"grid g-4"},[kpi({label:L("أخطاء حرجة","Critical"),value:s.counts?.critical,tone:"red"}),kpi({label:L("أخطاء","Errors"),value:s.counts?.error,tone:"red"}),kpi({label:L("تحذيرات","Warnings"),value:s.counts?.warning,tone:"gold"}),kpi({label:L("أيام التقويم","Calendar days"),value:c.calendarDays})]),
 h("div",{class:"grid g-3"},[kpi({label:L("حزم مقارنة مستقلة","Independent payloads"),value:c.independentPayloads}),kpi({label:L("مطابقة الهويات","Identity matches"),value:c.identityMatched==null?null:c.identityMatched+" / "+c.identityExpected}),kpi({label:L("تأخر الاستلام بالثواني","Ingest lag (s)"),value:s.ingestLagSeconds})]),refresh]}),
 card({title:L("سجل المشاكل الفعلي","Actual incident history"),desc:i.truncated?L("أحدث 200 سجل فقط","Latest 200 records only"):L("قراءة فقط","Read only"),body:[table({columns:[{key:"incident_id",label:L("الرقم","ID")},{key:"message",label:L("التفاصيل","Details")},{key:"severity",label:L("الخطورة","Severity")},{key:"status",label:L("الحالة","State")},{key:"occurrences",label:L("التكرار","Occurrences")}],rows:i.rows||[],empty:L("لا توجد سجلات في النطاق","No records in scope")})]})];
 }
 if(id==="notifications"){
 const data=await api.request("notifications.list");return [card({title:L("تنبيهات Guardian الداخلية","Guardian in-console alerts"),desc:L("مرشحات تنبيه محفوظة، ليست إشعارات خارجية مرسلة","Stored notification candidates, not externally delivered messages"),body:[refresh,table({columns:[{key:"incident_id",label:L("المشكلة","Incident")},{key:"event_type",label:L("الحدث","Event")},{key:"severity",label:L("الخطورة","Severity")},{key:"observed_at",label:L("التوقيت","Time")}],rows:data.rows||[],empty:L("لا توجد تنبيهات مسجلة","No recorded alerts")})]})];
 }return [];
}
