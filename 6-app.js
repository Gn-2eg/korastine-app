!function(){if(/^(gn-2eg\.github\.io|korastine\.de5\.net|localhost|127\.0\.0\.1)$/.test(location.hostname)){!function(){var e=/[?&]hl=([a-j])\b/.exec(location.search);document.documentElement.classList.add("hl-"+(e?e[1]:"j"));document.documentElement.classList.add("cd-1"),document.documentElement.classList.add("mb-8")}(),window.KS_DATA;var e=["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"],n=window.KS_LIVE,t={};function KSWRAP(KSID,f){return function(e){var KT=n.team,KL=n.teamLogo,TI=n.teamIn,KC=n._ksLogoComp;n._ksLogoComp=KSID;n.team=function(a){return(TI||KT)(KSID,a)};n.teamLogo=function(a){return KL((TI||KT)(KSID,a))};try{return f(e)}finally{n.team=KT,n.teamLogo=KL;n._ksLogoComp=KC}}}n.COMPS.forEach(function(e){t[e.id]=e.name});var a=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"],i=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"],o=0,r=0,d=null,l=null,s=null,L=null,c=0,u=null,p={egy:["الدوري المصري","الدوري المصري الممتاز"],egycup:["كأس مصر"],egylc:["كأس الرابطة المصرية","كأس الرابطة","كأس عاصمة مصر","كأس العاصمة"],egysuper:["كأس السوبر المصري"],"ksa.1":["الدوري السعودي للمحترفين","دوري روشن السعودي","دوري روشن"],"ksa.kings.cup":["كأس خادم الحرمين الشريفين"],"esp.1":["الدوري الإسباني"],"ita.1":["الدوري الإيطالي"],"ger.1":["الدوري الألماني"],"fra.1":["الدوري الفرنسي"],"tur.1":["الدوري التركي","الدوري التركي الممتاز","الدوري التركي لكرة القدم"],"eng.1":["الدوري الإنجليزي الممتاز","الدوري الإنجليزي"],"uefa.champions":["دوري أبطال أوروبا"],"uefa.europa":["الدوري الأوروبي"],"uefa.europa.conf":["دوري المؤتمر الأوروبي","دوري المؤتمر"],"caf.champions":["دوري أبطال إفريقيا","دوري أبطال أفريقيا"],"caf.confed":["كأس الكونفدرالية","كأس الكونفدرالية الأفريقية"],"caf.supercup":["كأس السوبر الأفريقي"],"afc.champions":["دوري أبطال آسيا للنخبة"],"fifa.world":["كأس العالم"],"caf.nations":["كأس الأمم الأفريقية"],"uefa.euro":["كأس الأمم الأوروبية"],"conmebol.america":["كوبا أمريكا"],"afc.asian.cup":["كأس آسيا"],"uefa.nations":["دوري الأمم الأوروبية"],"fifa.friendly":["مباريات ودية","ودية"],"eng.fa":["كأس الاتحاد الإنجليزي"],"eng.league_cup":["كأس الرابطة الإنجليزية"],"esp.copa_del_rey":["كأس ملك إسبانيا"],"ita.coppa_italia":["كأس إيطاليا"],"usa.1":["الدوري الأمريكي"],uae:["الدوري الإماراتي"],"arab.cup":["كأس العرب"]},h={},f={};try{f=JSON.parse(localStorage.getItem("ks_tc")||"{}")}catch(e){}var g=[],m=!1,v=6,C=null,y="",b=!0,w=["egy","egycup","egylc","egysuper","uefa.champions","eng.1","esp.1","ita.1","ger.1","fra.1","tur.1","uefa.europa","uefa.europa.conf","caf.champions","caf.confed","caf.supercup","ksa.1","ksa.kings.cup","fifa.world","caf.nations","uefa.euro","conmebol.america","afc.asian.cup","arab.cup","uefa.nations","fifa.friendly","afc.champions","fifa.worldq.caf","fifa.worldq.uefa","fifa.worldq.afc","fifa.worldq.conmebol","eng.fa","eng.league_cup","esp.copa_del_rey","ita.coppa_italia","uae","usa.1"],E=0;var KSFastPending=false,KSFastAt=0,KSFullAt=0,KSFastFailures=0;
setInterval(function(){
 var view=document.getElementById("view-scores"),now=Date.now();if(document.hidden||o!==0||!view||view.hidden||!C||!C.matches.length||KSShownDay!==n.dkey(Z(0)))return;
 var rate=n.liveInterval(C.matches,now),fullRate=rate===60000?60000:30000;
 if((!KSFullAt||now-KSFullAt>=fullRate)&&!KSActiveRequest){KSFullAt=now;Y(true)}
 if(rate===60000||!n.hasFastLive(C.matches,now)||KSFastPending||now-KSFastAt<Math.max(rate,Math.min(60000,2000*Math.pow(2,KSFastFailures))))return;
 KSFastAt=now;KSFastPending=true;var prior=C,day=KSShownDay;
 n.refreshLive(prior.matches).then(function(result){
 if(!result||!result.matched){KSFastFailures=Math.min(5,KSFastFailures+1);return}
 KSFastFailures=0;if(document.hidden||o!==0||view.hidden||!C||KSShownDay!==day||day!==n.dkey(Z(0))||!result.changed)return;
 var fastByKey=new Map(result.matches.map(function(m){return [KSGoalKey(m),m]}));var next=KSKeepFastState(Object.assign({},C,{matches:C.matches.map(function(m){var x=fastByKey.get(KSGoalKey(m));return x&&x.home===m.home&&x.away===m.away&&Math.abs(x.date-m.date)<=300000?n.liveFields(m,x):m})}),C);KSRS(next,true);if(window.KSGoalUpdate&&!next.stale)window.KSGoalUpdate(next.matches,KSGoalKey);
 }).catch(function(){KSFastFailures=Math.min(5,KSFastFailures+1)}).finally(function(){KSFastPending=false});
},1000),document.addEventListener("visibilitychange",function(){if(!document.hidden&&o===0){KSFastAt=0;KSFastFailures=0;KSFullAt=Date.now();Y(true)}});var k={scores:"view-scores",news:"view-news",predict:"view-predict",highlights:"view-highlights",lockers:"view-lockers",leagues:"view-leagues",more:"view-more",compare:"view-compare"},x=null;window.addEventListener("beforeinstallprompt",function(e){e.preventDefault(),x=e;var n=document.getElementById("installBtn");n.hidden=!1,n.addEventListener("click",function(){n.hidden=!0,x.prompt()})}),"serviceWorker"in navigator&&window.addEventListener("load",function(){var e=!!navigator.serviceWorker.controller;navigator.serviceWorker.register("sw.js").catch(function(){}),navigator.serviceWorker.addEventListener("controllerchange",function(){e&&!window.__ksReloaded&&(window.__ksReloaded=!0,location.reload())})}),q(),function(){var e=document.getElementById("compFilter");e&&e.addEventListener("change",function(){"__live"!==(y=e.value)||0===z()?C&&R(C):X(0)})}(),Promise.resolve().then(function(){Y(!1)}),function(){var e=document.getElementById("leagueBlocks");if(e){var n=!1,t=0,a=0,i=!1;e.addEventListener("mousedown",function(o){n=!0,i=!1,t=o.pageX,a=e.scrollLeft,e.classList.add("grab")}),window.addEventListener("mouseup",function(){n=!1,e.classList.remove("grab")}),window.addEventListener("mousemove",function(o){if(n){var r=o.pageX-t;Math.abs(r)>4&&(i=!0),e.scrollLeft=a-r}}),e.addEventListener("click",function(e){i&&(e.preventDefault(),e.stopPropagation())},!0)}}();var M={tables:null,t:{},s:{}},S=null,_="table",I=0,N="https://korastine-live-proxy.gn-acc.workers.dev/confed";window.addEventListener("popstate",function(){var e=document.getElementById("ksDash");e&&!e.hidden&&se(!0)});var B=null;window.addEventListener("hashchange",Q),Q()}function D(n){return String(n).replace(/\d/g,function(n){return e[+n]})}function O(e,n,t){var a=document.createElement(e);return n&&(a.className=n),null!=t&&(a.textContent=t),a}var KSVisibleLogoBudget=0;function KSThumbURL(url){var m=/^logos\/mirror\/([a-f0-9]{24})\.(?:png|webp|jpg)$/.exec(url||"");return m?"logos/thumb-v2/"+m[1]+".webp":url}function A(e,n){if(!e)return null;var t=O("img",n||"logo"),a=/^https:\/\/a\.espncdn\.com(\/i\/(?:team|league)logos\/[^?]+?\.png)$/.exec(e);return a&&(t.dataset.full="https://a.espncdn.com"+a[1],e="https://a.espncdn.com/combiner/i?img="+a[1]+"&w="+(/lg-logo/.test(n||"")?72:112)+"&h="+(/lg-logo/.test(n||"")?72:112)),t.alt="",t.loading=KSVisibleLogoBudget>0||/mb8-logo|fl-logo/.test(n||"")?"eager":"lazy",t.decoding="async",t.loading==="eager"&&(t.fetchPriority="high",KSVisibleLogoBudget=Math.max(0,KSVisibleLogoBudget-1)),((!n||n==="logo"||n==="logo lg-logo"||n==="mb8-logo")&&KSThumbURL(e)!==e&&(t.dataset.full=e,e=KSThumbURL(e))),t.src=e,t.addEventListener("error",function(){if(t.dataset.full&&!t.dataset.retry)return t.dataset.retry="1",void(t.src=t.dataset.full);var e=window.KS_LIVE&&window.KS_LIVE.UNKNOWN_LOGO||"";if(e&&!t.dataset.ph&&t.getAttribute("src")!==e)return t.dataset.ph="1",void(t.src=e);t.parentNode&&t.parentNode.removeChild(t)}),t}function j(e){return String(null==e?"":e).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,"").replace(/[\u0623\u0625\u0622\u0671]/g,"ا").replace(/\u0649/g,"ي").replace(/\u0629/g,"ه").replace(/[|\u060C,.()\-\u2013\u2014]/g," ").replace(/\s+/g," ").trim()}function P(e,n,t){return!!(e&&e.kick&&Math.abs(e.kick-n)<=6e4*t)}function T(e,n,t){if(!e)return null;var a=e.filter(function(e){return P(e,n,t)});return 1===a.length?a[0]:null}function H(e){return new Date(e).toLocaleTimeString("ar-EG",{hour:"numeric",minute:"2-digit",hour12:!0})}function Z(e){var n=new Date;return n.setHours(12,0,0,0),n.setDate(n.getDate()+e),n}function q(){
 var host=document.getElementById("dayStrip"),today=n.dkey(Z(0));
 if(host.dataset.ksDay!==today||host.children.length!==61){
   host.innerHTML="";host.dataset.ksDay=today;
   for(var offset=-30;offset<=30;offset++)(function(offset){
     var date=Z(offset),button=O("button","day");button.type="button";
     button.dataset.offset=String(offset);button.setAttribute("aria-label",date.toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long",year:"numeric"}));
     button.appendChild(O("small",null,offset===0?"النهارده":a[date.getDay()]));
     button.appendChild(O("b",null,D(date.getDate())));button.appendChild(O("small",null,i[date.getMonth()]));
     button.addEventListener("click",function(){if(o!==offset){o=offset;q();Y(!1)}});host.appendChild(button);
   })(offset);
 }
 var selected=null;
 Array.prototype.forEach.call(host.children,function(button){var on=Number(button.dataset.offset)===o;button.classList.toggle("on",on);if(on){button.setAttribute("aria-current","date");selected=button}else button.removeAttribute("aria-current")});
 if(selected&&selected.scrollIntoView)selected.scrollIntoView({inline:"center",block:"nearest"});
}function W(e,n,t){if(t){var a=O("div","fact");a.appendChild(O("span",null,n)),a.appendChild(O("b",null,String(t))),e.appendChild(a)}}function F(e,n){return e?void 0!==f[e]?n(f[e]):(g.push([e,n]),void K()):n("0")}function K(){if(!m&&g.length){m=!0;var e=g.shift(),n=new Image,t=!1;n.crossOrigin="anonymous",n.onload=function(){a(function(e){try{var n=document.createElement("canvas");n.width=n.height=20;var t=n.getContext("2d");t.drawImage(e,0,0,20,20);for(var a=t.getImageData(0,0,20,20).data,i={},o=null,r=0,d=0;d<a.length;d+=4)if(!(a[d+3]<160)){var l=a[d],s=a[d+1],L=a[d+2],c=Math.max(l,s,L),u=Math.min(l,s,L),p=(c+u)/510,h=c===u?0:(c-u)/(255-Math.abs(c+u-255));if(!(p>.88||p<.16||h<.25)){var f=(l>>5)+","+(s>>5)+","+(L>>5),g=i[f]||(i[f]={w:0,r:0,g:0,b:0}),m=1+2*h;g.w+=m,g.r+=l*m,g.g+=s*m,g.b+=L*m,g.w>r&&(r=g.w,o=g)}}return!o||r<3?"0":[Math.round(o.r/o.w),Math.round(o.g/o.w),Math.round(o.b/o.w)].join(",")}catch(e){return"0"}}(n))},n.onerror=function(){a("0")},setTimeout(function(){a("0")},6e3),n.src=e[0]}function a(n){t||(t=!0,f[e[0]]=n,function(){try{localStorage.setItem("ks_tc",JSON.stringify(f))}catch(e){}}(),m=!1,e[1](n),setTimeout(K,30))}}function G(e){var n=e.split(","),t=[13,26,31];return"rgb("+[0,1,2].map(function(e){return Math.round(.8*t[e]+.2*n[e])}).join(",")+")"}function V(e,n){var a=O("section","lg-group"+(e.card?" mcard"+("live"===e.list[0].status?" is-live-card":""):""));e.card&&!e.first||(a.id="lg-"+e.id.replace(/\W/g,"_"));for(var i=O("div","lg-label"),o=null,r=0;r<e.list.length;r++)if(e.list[r].leagueLogo){o=e.list[r].leagueLogo;break}var d=A(o,"logo lg-logo"),c=O("span","lg-name",t[e.id]+(e.more?" (تكملة)":""));if(document.documentElement.className.indexOf("hl-")>=0){var u=O("span","lg-unit");d&&u.appendChild(d),u.appendChild(c),i.appendChild(u)}else d&&i.appendChild(d),i.appendChild(c);if(e.card){var p=e.list[0].date,f="";try{f=new Date(p).toLocaleDateString("ar-EG",{day:"numeric",month:"long"})+" · "+H(p)}catch(e){f=H(p)}i.appendChild(O("b","lg-date",f))}else i.appendChild(O("b",null,D(e.n)+" ماتش"));if(i.appendChild(O("span","lg-chev","‹")),i.setAttribute("role","button"),i.tabIndex=0,i.classList.add("lg-tap"),i.setAttribute("aria-label",t[e.id]+" — الترتيب والهدافين"),i.addEventListener("click",function(){Le(e.id)}),i.addEventListener("keydown",function(n){"Enter"!==n.key&&" "!==n.key||(n.preventDefault(),Le(e.id))}),document.documentElement.classList.contains("hl-j")){var g=i.querySelector(".lg-date");i.textContent="";var m=O("span","j-tile");d?m.appendChild(d):m.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#e6b94a" stroke-width="1.8"><path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M12 13v4M8.5 20h7"/></svg>';var v=O("span","j-blk");v.appendChild(O("span","j-name",t[e.id]+(e.more?" (تكملة)":"")));var C=O("span","j-sub");C.appendChild(O("span",null,"الهدافين")),C.appendChild(O("i","j-sep")),C.appendChild(O("span",null,"الترتيب")),v.appendChild(C),i.appendChild(m),i.appendChild(v),i.appendChild(O("span","j-chev","‹")),g&&i.appendChild(g)}return n&&(a.style.animationDelay=45*n+"ms"),a.appendChild(i),e.list.forEach(function(e){a.appendChild(function(e){var n=O("div","match-wrap"),a=O("div","match-row"+("live"===e.status?" is-live":"")),i=O("div","team");i.appendChild(A(e.homeLogo)||O("span","dot")),i.appendChild(O("span",null,e.home));var o=O("div","center"),r=!isNaN(e.hs)&&!isNaN(e.as);if(("live"===e.status||"ft"===e.status)&&r){var d=O("span","score score-nums");d.appendChild(O("span",null,String(e.hs))),d.appendChild(O("span","sep","-")),d.appendChild(O("span",null,String(e.as))),o.appendChild(d),o.appendChild("live"===e.status?KSCardLiveMinute(e):O("span","minute ft","انتهت"))}else o.appendChild("live"===e.status?KSCardLiveMinute(e):O("span","time",window.KS_LIVE.statusLabel(e.status)||("ft"===e.status?"انتهت":H(e.date))));var pl=window.KS_LIVE.penaltyLabel(e);pl&&o.appendChild(O("span","minute ft",pl));var c=O("div","team away");c.appendChild(A(e.awayLogo)||O("span","dot")),c.appendChild(O("span",null,e.away));var u=document.documentElement.classList.contains("cd-1"),p=O("button","more-btn"+(u?" pill":""),u?"تفاصيل المباراة":"المزيد");u&&p.appendChild(O("i","chev")),p.type="button",p.setAttribute("aria-expanded","false"),u||o.appendChild(p),a.appendChild(i),a.appendChild(o),a.appendChild(c);a.dataset.k=e.home+"|"+e.away;a.dataset.comp=e.comp||"";a.dataset.homeRaw=e.homeRaw||e.home;a.dataset.awayRaw=e.awayRaw||e.away;a.dataset.homeId=e.homeId||"";a.dataset.awayId=e.awayId||"";a.dataset.gk=KSGoalKey(e);a.dataset.d=e.date||"";a.dataset.st=e.status||"";a.dataset.hs=(e.hs==null?"":e.hs);a.dataset.as=(e.as==null?"":e.as);var f=O("div","match-more");f.hidden=!0,W(f,"البطولة",t[e.comp]),W(f,"الحالة",window.KS_LIVE.statusLabel(e.status)||function(e){if(!e)return"";var n=String(e).trim();return/^scheduled$/i.test(n)?"لسه ما بدأتش":/^(ft|full time|full-time)$/i.test(n)?"انتهت":/^(ht|half time)$/i.test(n)?"بين الشوطين":/^(postponed|pst)$/i.test(n)?"مؤجلة":/^(1h|2h|et|bt|live)$/i.test(n)?"شغالة دلوقتي":/[\u0600-\u06FF]/.test(n)?n:""}(e.detail)),W(f,"التوقيت",function(e){try{return new Date(e).toLocaleString("ar-EG",{weekday:"long",day:"numeric",month:"long",hour:"numeric",minute:"2-digit"})}catch(n){return H(e)}}(e.date)+" (بتوقيتك)");var g=KSCardMetadata(e,h&&h[e.comp==="egycap"?"egylc":e.comp],Date.now(),function(c,x){return window.KS_LIVE.teamIn(c,x)});return W(f,"الملعب",g.venue),W(f,"القناة الناقلة",g.channel),W(f,"المعلق",g.commentator),W(f,"الحكم",e.referee),a.addEventListener("click",function(ev){if(!ev.target.closest("button,a,input,select,textarea"))p.click()}),p.addEventListener("click",function(){if(f.hidden){var q=document.querySelectorAll(".match-more");for(var z=0;z<q.length;z++){var mm=q[z];if(mm!==f&&!mm.hidden){mm.hidden=!0;var bb=mm.parentNode?mm.parentNode.querySelector(".more-btn"):null;bb&&(bb.setAttribute("aria-expanded","false"),u||(bb.textContent="المزيد"))}}}f.hidden=!f.hidden,u||(p.textContent=f.hidden?"المزيد":"أقل"),p.setAttribute("aria-expanded",f.hidden?"false":"true");if(!f.hidden&&!f.querySelector(".mc-root")&&!f.dataset.mcLoading&&window.KSLoadMatchCenter){f.dataset.mcLoading="1";window.KSLoadMatchCenter(function(ok){delete f.dataset.mcLoading;if(!f.isConnected||f.hidden)return;if(ok&&!f.querySelector(".mc-root"))f.appendChild(window.KSMC.actions(e,{compName:t[e.comp]||"",time:window.KS_LIVE.statusLabel(e.status)||H(e.date)}));else if(!ok&&!f.querySelector(".mc-unavailable"))f.appendChild(O("p","mc-unavailable","تفاصيل المباراة غير متاحة مؤقتًا."))})}}),n.appendChild(a),u&&n.appendChild(p),n.appendChild(f),n}(e))}),e.card&&document.documentElement.classList.contains("cd-1")&&function(e,n){F(n.homeLogo,function(t){F(n.awayLogo,function(n){if("0"!==t||"0"!==n){var a="0"===t?"rgb(13,26,31)":G(t),i="0"===n?"rgb(13,26,31)":G(n);e.style.background="linear-gradient(to left,"+a+","+i+")"}})})}(a,e.list[0]),a}function $(){var e=document.getElementById("fxSheet");e&&(e.hidden=!0),document.body.classList.remove("fx-open")}function J(e,n,t,a,i,o,r){var d=O("button","fx-row"+(i?" on":"")+(o?" dim":""));d.type="button",d.setAttribute("role","option"),d.setAttribute("aria-selected",i?"true":"false");var l=O("span","fx-ic");if(r)l.textContent=r;else{var s=A(t,"logo");s&&l.appendChild(s)}return d.appendChild(l),d.appendChild(O("span","fx-nm",n)),d.appendChild(O("span","fx-n",D(a))),d.addEventListener("click",function(){!function(e){var n=document.getElementById("compFilter");n&&(n.value=e,n.dispatchEvent(new Event("change"))),$()}(e)}),d}function R(e,a){KSVisibleLogoBudget=0;(e.matches||[]).forEach(function(m){if(m.comp==="egy")m.leagueLogo=n.compLogo("egy")});C=e;if(window.KS_AR&&window.KS_ARX){try{e.matches.forEach(function(m){if(window.KS_ARX[m.home])m.home=window.KS_ARX[m.home];if(window.KS_ARX[m.away])m.away=window.KS_ARX[m.away]})}catch(_x){}}function KSNOTES(host){var n=document.getElementById("ksNotes");if(!n||n.parentNode!==host.parentNode){n=O("div","ks-notes");n.id="ksNotes";host.parentNode.insertBefore(n,host.nextSibling)}n.innerHTML="";return n}try{window.KSREDRAW=function(){R(C)}}catch(_e){}var i=document.getElementById("leagueBlocks"),o=document.getElementById("leagueRail");i.innerHTML="",o.innerHTML="";var r={},d=[],l=e.matches.filter(function(e){return"live"===e.status}),s="__live"===y,FN=e.matches.filter(function(e){return"ft"===e.status}),FI="__fin"===y,RK=function(m){return"live"===m.status?0:"ft"===m.status?2:1};(s?l:FI?FN:e.matches).forEach(function(e){r[e.comp]||(r[e.comp]=[],d.push(e.comp)),r[e.comp].push(e)});var L={};n.COMPS.forEach(function(e,n){L[e.id]=n}),d.sort(function(e,n){return L[e]-L[n]}),function(){var e=document.getElementById("compFilter");if(e&&"v2"!==e.dataset.sig){e.innerHTML="";var t=O("option",null,"● مباشر");t.value="__live",e.appendChild(t);var t2=O("option",null,"✓ انتهت");t2.value="__fin",e.appendChild(t2);var a=O("option",null,"كل البطولات");a.value="",e.appendChild(a),i("الدوريات",n.COMPS.filter(function(e){return!e.cup})),i("الكؤوس",n.COMPS.filter(function(e){return e.cup})),e.dataset.sig="v2",e.value=y||""}function i(n,t){if(t.length){var a=document.createElement("optgroup");a.label=n,t.forEach(function(e){var n=O("option",null,e.name);n.value=e.id,a.appendChild(n)}),e.appendChild(a)}}}();var c=document.querySelector("#compFilter option[value='__live']");c&&(c.textContent="● مباشر ("+D(l.length)+")");var c2=document.querySelector("#compFilter option[value='__fin']");c2&&(c2.textContent="✓ انتهت ("+D(FN.length)+")"),function(e,t){if(b){var a=document.querySelector(".filter-row"),i=document.getElementById("compFilter");if(a&&i){a.classList.add("fx");var o=function(e){var n={},t={};return e.matches.forEach(function(e){n[e.comp]=(n[e.comp]||0)+1,e.leagueLogo&&!t[e.comp]&&(t[e.comp]=e.leagueLogo)}),{cnt:n,logo:t}}(e),r=e.matches.length,d=y||"",l="__live"===d?"مباشر":"__fin"===d?"انتهت":d?(n.COMPS.filter(function(e){return e.id===d})[0]||{}).name||"":"كل البطولات",s="__live"===d?t:"__fin"===d?FN.length:d?o.cnt[d]||0:r,L=document.getElementById("fxBtn");L||((L=O("button","fx-btn")).id="fxBtn",L.type="button",L.setAttribute("aria-haspopup","listbox"),L.addEventListener("click",function(){var e=document.getElementById("fxSheet");e&&(e.hidden=!1,document.body.classList.add("fx-open"))}),a.appendChild(L)),L.innerHTML="";var c=d&&"__live"!==d&&"__fin"!==d?o.logo[d]||n.compLogo&&n.compLogo(d):null,u=O("span","fx-ic");if(c){var p=A(c,"logo");p&&u.appendChild(p)}else u.textContent="__live"===d?"●":"__fin"===d?"✓":"⚽";"__live"===d&&u.classList.add("live"),L.appendChild(u),L.appendChild(O("span","fx-nm",l)),L.appendChild(O("span","fx-n",D(s))),L.appendChild(O("span","fx-chev","▾"));var h=document.getElementById("fxSheet");h||((h=O("div","fx-ov")).id="fxSheet",h.hidden=!0,h.addEventListener("click",function(e){e.target===h&&$()}),document.addEventListener("keydown",function(e){"Escape"===e.key&&$()}),document.body.appendChild(h)),h.innerHTML="";var f=O("div","fx-panel");f.setAttribute("role","dialog"),f.setAttribute("aria-label","اختار بطولة");var g=O("div","fx-head");g.appendChild(O("h3",null,"اختار البطولة"));var m=O("button","fx-x","✕");m.type="button",m.setAttribute("aria-label","قفل"),m.addEventListener("click",$),g.appendChild(m),f.appendChild(g);var v=O("div","fx-list");v.setAttribute("role","listbox"),v.appendChild(J("__live","مباشر دلوقتي",null,t,"__live"===d,!1,"●")),v.querySelector(".fx-ic").classList.add("live"),v.appendChild(J("__fin","انتهت",null,FN.length,"__fin"===d,!1,"✓")),v.appendChild(J("","كل البطولات",null,r,""===d,!1,"⚽"));var C=n.COMPS.filter(function(e){return o.cnt[e.id]}),w=n.COMPS.filter(function(e){return!o.cnt[e.id]});C.length&&v.appendChild(O("div","fx-sec","ماتشات في اليوم المختار")),C.forEach(function(e){v.appendChild(J(e.id,e.name,o.logo[e.id]||n.compLogo&&n.compLogo(e.id),o.cnt[e.id],d===e.id,!1))}),w.length&&v.appendChild(O("div","fx-sec","مفيش ماتشات في اليوم ده")),w.forEach(function(e){v.appendChild(J(e.id,e.name,o.logo[e.id]||n.compLogo&&n.compLogo(e.id),0,d===e.id,!0))}),f.appendChild(v),h.appendChild(f)}}}(e,l.length),y&&!s&&!FI&&(d=r[y]?[y]:[]);var u=d.map(function(e){return{id:e,list:r[e],n:r[e].length}}),p=[],h={items:[],n:0};u.forEach(function(e){for(var n=e.list.slice(),t=0;n.length;){h.n>=v&&(p.push(h),h={items:[],n:0});var a=v-h.n,i=Math.min(a,n.length);h.items.push({id:e.id,list:n.slice(0,i),n:i,more:t>0}),h.n+=i,t+=i,n=n.slice(i),h.n>=v&&(p.push(h),h={items:[],n:0})}}),h.items.length&&p.push(h);var f=[];u.forEach(function(e){e.list.forEach(function(n){f.push({id:e.id,list:[n],n:1,card:!0})})}),f.sort(function(e,n){var a=e.list[0],b=n.list[0],ra=RK(a),rb=RK(b);return ra-rb||(2===ra?b.date-a.date:a.date-b.date)||L[e.id]-L[n.id]});var g={};f.forEach(function(e){e.first=!g[e.id],g[e.id]=1}),p=[];for(var m=0;m<f.length;m+=4)p.push({items:f.slice(m,m+4),n:4});KSVisibleLogoBudget=8;var w=0;p.forEach(function(e){var n=O("div","col");e.items.forEach(function(e){n.appendChild(V(e,w++))}),i.appendChild(n)}),KSVisibleLogoBudget=0,u.forEach(function(e){var n=O("li"),a=O("a");a.href="#/scores",a.addEventListener("click",function(n){n.preventDefault();var t=document.getElementById("lg-"+e.id.replace(/\W/g,"_"));t&&t.scrollIntoView({behavior:"smooth",block:"start"})}),a.appendChild(O("span",null,t[e.id])),a.appendChild(O("b",null,D(e.n))),n.appendChild(a),o.appendChild(n)});var E=document.getElementById("dataStatus"),NB=KSNOTES(i);if(!f.length){NB.appendChild(O("p","note",e.loading?"بنحمّل مباريات اليوم المختار…":s?"مفيش ماتشات شغالة دلوقتي.":FI?"مفيش ماتشات انتهت النهارده.":e.matches.length?"مفيش ماتشات اليوم ده.":(!e.matches.length&&e.errors&&(navigator.onLine===false||document.documentElement.classList.contains("ks-is-offline")))?"مفيش اتصال، واليوم ده مش محفوظ على الجهاز. هيظهر لما ترجع أونلاين.":e.errors?"بيانات اليوم غير مكتملة حاليًا. جرّب تاني.":e.stale?"لا توجد مباريات في آخر بيانات محفوظة.":Z(z()).getTime()>Z(0).getTime()?"لم تُعلن مباريات لهذا اليوم في المصادر المتاحة حتى الآن.":"مفيش ماتشات في اليوم ده."))}var k=(e.loading?"بنحمّل باقي الماتشات…":(e.stale?"بيانات محفوظة · ":"")+(Number.isFinite(e.at)&&e.at>0?"آخر تحديث "+(new Date(e.at).toDateString()===new Date().toDateString()?H(e.at):new Date(e.at).toLocaleString("ar-EG",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}))+" · بتوقيتك":"آخر تحديث غير متاح"));e.errors&&(k+=" · تعذّر تحديث "+D(e.errors)+" بطولة"),E.textContent=k;var x=e.matches.filter(function(e){return"live"===e.status}).length;document.getElementById("liveCount").textContent=D(x),function(e){var n=document.getElementById("featured");if(n._ksBannerCleanup){n._ksBannerCleanup();n._ksBannerCleanup=null}n.innerHTML="";var _mb=(/mb-([1-8])\b/.exec(document.documentElement.className)||[])[1]||"";var a=function(e){e.forEach(function(m){m.__fav=0});var n=e.filter(function(e){return"live"===e.status}),t=e.filter(function(e){return"upcoming"===e.status}),a=e.filter(function(e){return"ft"===e.status}),i=function(e,n){return U(e)-U(n)||e.date-n.date},pickFrom=function(l){var ln=l.filter(function(m){return"live"===m.status}),lt=l.filter(function(m){return"upcoming"===m.status}),lf=l.filter(function(m){return"ft"===m.status});return ln.length?ln.slice().sort(i)[0]:lt.length?lt.slice().sort(i)[0]:lf.length?lf.slice().sort(function(e,n){return U(e)-U(n)||n.date-e.date})[0]:null};var fv=window.KSFAV?window.KSFAV.keys():[];if(fv.length){var kf=window.KSFAV.key,fm=pickFrom(e.filter(function(m){return fv.indexOf(kf(m.home))>=0||fv.indexOf(kf(m.away))>=0}));if(fm){fm.__fav=1;return fm}}var d=pickFrom(e);return d||e[0]}(e);if(n.hidden=!a,a){if(_mb){MBF(a,_mb,n,t);return}var i=O("div","fl-wrap");i.innerHTML='<svg class="fl-svg" viewBox="0 0 230 120" preserveAspectRatio="none" aria-hidden="true"><path d="M-6.0 -8.9L1.6 -7.3L9.1 -5.7L16.7 -4.2L24.2 -2.8L31.8 -1.6L39.4 -0.6L46.9 0.3L54.5 0.9L62.1 1.3L69.6 1.5L77.2 1.5L84.8 1.3L92.3 1.1L99.9 0.7L107.4 0.3L115.0 0.0L122.6 -0.3L130.1 -0.4L137.7 -0.4L145.2 -0.1L152.8 0.4L160.4 1.3L167.9 2.4L175.5 3.9L183.1 5.7L190.6 7.8L198.2 10.1L205.8 12.8L213.3 15.7L220.9 18.7L228.4 21.9L236.0 25.1L236.0 31.7L228.4 29.0L220.9 26.4L213.3 23.8L205.8 21.5L198.2 19.3L190.6 17.4L183.1 15.7L175.5 14.3L167.9 13.2L160.4 12.4L152.8 11.8L145.2 11.5L137.7 11.4L130.1 11.5L122.6 11.7L115.0 12.0L107.4 12.3L99.9 12.6L92.3 12.8L84.8 12.9L77.2 12.8L69.6 12.5L62.1 12.0L54.5 11.3L46.9 10.3L39.4 9.0L31.8 7.6L24.2 5.9L16.7 4.0L9.1 2.0L1.6 -0.1L-6.0 -2.3Z" fill="#000000"/><path d="M-6.0 -2.3L1.6 -0.1L9.1 2.0L16.7 4.0L24.2 5.9L31.8 7.6L39.4 9.0L46.9 10.3L54.5 11.3L62.1 12.0L69.6 12.5L77.2 12.8L84.8 12.9L92.3 12.8L99.9 12.6L107.4 12.3L115.0 12.0L122.6 11.7L130.1 11.5L137.7 11.4L145.2 11.5L152.8 11.8L160.4 12.4L167.9 13.2L175.5 14.3L183.1 15.7L190.6 17.4L198.2 19.3L205.8 21.5L213.3 23.8L220.9 26.4L228.4 29.0L236.0 31.7L236.0 38.3L228.4 36.1L220.9 34.0L213.3 32.0L205.8 30.1L198.2 28.4L190.6 27.0L183.1 25.7L175.5 24.7L167.9 24.0L160.4 23.5L152.8 23.2L145.2 23.1L137.7 23.2L130.1 23.4L122.6 23.7L115.0 24.0L107.4 24.3L99.9 24.5L92.3 24.6L84.8 24.5L77.2 24.2L69.6 23.6L62.1 22.8L54.5 21.7L46.9 20.3L39.4 18.6L31.8 16.7L24.2 14.5L16.7 12.2L9.1 9.6L1.6 7.0L-6.0 4.3Z" fill="#ffffff"/><path d="M-6.0 4.3L1.6 7.0L9.1 9.6L16.7 12.2L24.2 14.5L31.8 16.7L39.4 18.6L46.9 20.3L54.5 21.7L62.1 22.8L69.6 23.6L77.2 24.2L84.8 24.5L92.3 24.6L99.9 24.5L107.4 24.3L115.0 24.0L122.6 23.7L130.1 23.4L137.7 23.2L145.2 23.1L152.8 23.2L160.4 23.5L167.9 24.0L175.5 24.7L183.1 25.7L190.6 27.0L198.2 28.4L205.8 30.1L213.3 32.0L220.9 34.0L228.4 36.1L236.0 38.3L236.0 44.9L228.4 43.3L220.9 41.7L213.3 40.2L205.8 38.8L198.2 37.6L190.6 36.6L183.1 35.7L175.5 35.1L167.9 34.7L160.4 34.5L152.8 34.5L145.2 34.7L137.7 34.9L130.1 35.3L122.6 35.7L115.0 36.0L107.4 36.3L99.9 36.4L92.3 36.4L84.8 36.1L77.2 35.6L69.6 34.7L62.1 33.6L54.5 32.1L46.9 30.3L39.4 28.2L31.8 25.9L24.2 23.2L16.7 20.3L9.1 17.3L1.6 14.1L-6.0 10.9Z" fill="#007a3d"/><path d="M-6.0 -8.9L95.6 18.7L-6.0 10.9Z" fill="#ce1126"/><path d="M-6.0 33.1L1.6 34.7L9.1 36.3L16.7 37.8L24.2 39.2L31.8 40.4L39.4 41.4L46.9 42.3L54.5 42.9L62.1 43.3L69.6 43.5L77.2 43.5L84.8 43.3L92.3 43.1L99.9 42.7L107.4 42.3L115.0 42.0L122.6 41.7L130.1 41.6L137.7 41.6L145.2 41.9L152.8 42.4L160.4 43.3L167.9 44.4L175.5 45.9L183.1 47.7L190.6 49.8L198.2 52.1L205.8 54.8L213.3 57.7L220.9 60.7L228.4 63.9L236.0 67.1L236.0 73.7L228.4 71.0L220.9 68.4L213.3 65.8L205.8 63.5L198.2 61.3L190.6 59.4L183.1 57.7L175.5 56.3L167.9 55.2L160.4 54.4L152.8 53.8L145.2 53.5L137.7 53.4L130.1 53.5L122.6 53.7L115.0 54.0L107.4 54.3L99.9 54.6L92.3 54.8L84.8 54.9L77.2 54.8L69.6 54.5L62.1 54.0L54.5 53.3L46.9 52.3L39.4 51.0L31.8 49.6L24.2 47.9L16.7 46.0L9.1 44.0L1.6 41.9L-6.0 39.7Z" fill="#000000"/><path d="M-6.0 39.7L1.6 41.9L9.1 44.0L16.7 46.0L24.2 47.9L31.8 49.6L39.4 51.0L46.9 52.3L54.5 53.3L62.1 54.0L69.6 54.5L77.2 54.8L84.8 54.9L92.3 54.8L99.9 54.6L107.4 54.3L115.0 54.0L122.6 53.7L130.1 53.5L137.7 53.4L145.2 53.5L152.8 53.8L160.4 54.4L167.9 55.2L175.5 56.3L183.1 57.7L190.6 59.4L198.2 61.3L205.8 63.5L213.3 65.8L220.9 68.4L228.4 71.0L236.0 73.7L236.0 80.3L228.4 78.1L220.9 76.0L213.3 74.0L205.8 72.1L198.2 70.4L190.6 69.0L183.1 67.7L175.5 66.7L167.9 66.0L160.4 65.5L152.8 65.2L145.2 65.1L137.7 65.2L130.1 65.4L122.6 65.7L115.0 66.0L107.4 66.3L99.9 66.5L92.3 66.6L84.8 66.5L77.2 66.2L69.6 65.6L62.1 64.8L54.5 63.7L46.9 62.3L39.4 60.6L31.8 58.7L24.2 56.5L16.7 54.2L9.1 51.6L1.6 49.0L-6.0 46.3Z" fill="#ffffff"/><path d="M-6.0 46.3L1.6 49.0L9.1 51.6L16.7 54.2L24.2 56.5L31.8 58.7L39.4 60.6L46.9 62.3L54.5 63.7L62.1 64.8L69.6 65.6L77.2 66.2L84.8 66.5L92.3 66.6L99.9 66.5L107.4 66.3L115.0 66.0L122.6 65.7L130.1 65.4L137.7 65.2L145.2 65.1L152.8 65.2L160.4 65.5L167.9 66.0L175.5 66.7L183.1 67.7L190.6 69.0L198.2 70.4L205.8 72.1L213.3 74.0L220.9 76.0L228.4 78.1L236.0 80.3L236.0 86.9L228.4 85.3L220.9 83.7L213.3 82.2L205.8 80.8L198.2 79.6L190.6 78.6L183.1 77.7L175.5 77.1L167.9 76.7L160.4 76.5L152.8 76.5L145.2 76.7L137.7 76.9L130.1 77.3L122.6 77.7L115.0 78.0L107.4 78.3L99.9 78.4L92.3 78.4L84.8 78.1L77.2 77.6L69.6 76.7L62.1 75.6L54.5 74.1L46.9 72.3L39.4 70.2L31.8 67.9L24.2 65.2L16.7 62.3L9.1 59.3L1.6 56.1L-6.0 52.9Z" fill="#007a3d"/><path d="M-6.0 33.1L95.6 60.7L-6.0 52.9Z" fill="#ce1126"/><path d="M-6.0 75.1L1.6 76.7L9.1 78.3L16.7 79.8L24.2 81.2L31.8 82.4L39.4 83.4L46.9 84.3L54.5 84.9L62.1 85.3L69.6 85.5L77.2 85.5L84.8 85.3L92.3 85.1L99.9 84.7L107.4 84.3L115.0 84.0L122.6 83.7L130.1 83.6L137.7 83.6L145.2 83.9L152.8 84.4L160.4 85.3L167.9 86.4L175.5 87.9L183.1 89.7L190.6 91.8L198.2 94.1L205.8 96.8L213.3 99.7L220.9 102.7L228.4 105.9L236.0 109.1L236.0 115.7L228.4 113.0L220.9 110.4L213.3 107.8L205.8 105.5L198.2 103.3L190.6 101.4L183.1 99.7L175.5 98.3L167.9 97.2L160.4 96.4L152.8 95.8L145.2 95.5L137.7 95.4L130.1 95.5L122.6 95.7L115.0 96.0L107.4 96.3L99.9 96.6L92.3 96.8L84.8 96.9L77.2 96.8L69.6 96.5L62.1 96.0L54.5 95.3L46.9 94.3L39.4 93.0L31.8 91.6L24.2 89.9L16.7 88.0L9.1 86.0L1.6 83.9L-6.0 81.7Z" fill="#000000"/><path d="M-6.0 81.7L1.6 83.9L9.1 86.0L16.7 88.0L24.2 89.9L31.8 91.6L39.4 93.0L46.9 94.3L54.5 95.3L62.1 96.0L69.6 96.5L77.2 96.8L84.8 96.9L92.3 96.8L99.9 96.6L107.4 96.3L115.0 96.0L122.6 95.7L130.1 95.5L137.7 95.4L145.2 95.5L152.8 95.8L160.4 96.4L167.9 97.2L175.5 98.3L183.1 99.7L190.6 101.4L198.2 103.3L205.8 105.5L213.3 107.8L220.9 110.4L228.4 113.0L236.0 115.7L236.0 122.3L228.4 120.1L220.9 118.0L213.3 116.0L205.8 114.1L198.2 112.4L190.6 111.0L183.1 109.7L175.5 108.7L167.9 108.0L160.4 107.5L152.8 107.2L145.2 107.1L137.7 107.2L130.1 107.4L122.6 107.7L115.0 108.0L107.4 108.3L99.9 108.5L92.3 108.6L84.8 108.5L77.2 108.2L69.6 107.6L62.1 106.8L54.5 105.7L46.9 104.3L39.4 102.6L31.8 100.7L24.2 98.5L16.7 96.2L9.1 93.6L1.6 91.0L-6.0 88.3Z" fill="#ffffff"/><path d="M-6.0 88.3L1.6 91.0L9.1 93.6L16.7 96.2L24.2 98.5L31.8 100.7L39.4 102.6L46.9 104.3L54.5 105.7L62.1 106.8L69.6 107.6L77.2 108.2L84.8 108.5L92.3 108.6L99.9 108.5L107.4 108.3L115.0 108.0L122.6 107.7L130.1 107.4L137.7 107.2L145.2 107.1L152.8 107.2L160.4 107.5L167.9 108.0L175.5 108.7L183.1 109.7L190.6 111.0L198.2 112.4L205.8 114.1L213.3 116.0L220.9 118.0L228.4 120.1L236.0 122.3L236.0 128.9L228.4 127.3L220.9 125.7L213.3 124.2L205.8 122.8L198.2 121.6L190.6 120.6L183.1 119.7L175.5 119.1L167.9 118.7L160.4 118.5L152.8 118.5L145.2 118.7L137.7 118.9L130.1 119.3L122.6 119.7L115.0 120.0L107.4 120.3L99.9 120.4L92.3 120.4L84.8 120.1L77.2 119.6L69.6 118.7L62.1 117.6L54.5 116.1L46.9 114.3L39.4 112.2L31.8 109.9L24.2 107.2L16.7 104.3L9.1 101.3L1.6 98.1L-6.0 94.9Z" fill="#007a3d"/><path d="M-6.0 75.1L95.6 102.7L-6.0 94.9Z" fill="#ce1126"/></svg>',n.appendChild(i);var o=O("span","featured-tag","live"===a.status?"● مباشر دلوقتي":"⭐ "+KSFeaturedTitle(a)),r=O("p","featured-league",t[a.comp]+" · "+H(a.date)),d=O("div","matchup"),l=O("div","side"),s=A(a.homeLogo,"logo hero-logo");s&&l.appendChild(s),l.appendChild(O("span","team-name",a.home));var L=O("div","score score-nums"),c=!isNaN(a.hs)&&!isNaN(a.as)&&"upcoming"!==a.status;L.appendChild(O("span",null,c?String(a.hs):"–")),L.appendChild(O("span","sep",":")),L.appendChild(O("span",null,c?String(a.as):"–"));var u=O("div","side away"),p=A(a.awayLogo,"logo hero-logo");p&&u.appendChild(p),u.appendChild(O("span","team-name",a.away)),d.appendChild(l),d.appendChild(L),d.appendChild(u);var h=O("div","featured-meta");h.appendChild(O("span","chip"+("live"===a.status?" live":""),"live"===a.status?"● "+D(a.minute||""):"ft"===a.status?"انتهت":"لسه ما بدأتش")),n.appendChild(o),n.appendChild(r),n.appendChild(d),n.appendChild(h);var f=parseInt((String(a.minute||"").match(/\d+/)||[])[0],10);if("live"===a.status&&f>0){var g=O("div","fl-prog"),m=O("i");m.style.width=Math.min(100,Math.round(f/90*100))+"%",g.appendChild(m),g.appendChild(O("b")),n.appendChild(g)}}}(e.matches)}function fitBN(){try{var vc=document.querySelector("#featured .mb8-vc");if(!vc)return;var cv=document.createElement("canvas").getContext("2d");vc.querySelectorAll(".mb8-vg").forEach(function(g){var nm=g.querySelector(".mb8-nm"),cr=g.querySelector(".mb8-vcr");if(!nm)return;nm.style.fontSize="";var cs=getComputedStyle(nm),base=parseFloat(cs.fontSize)||16;var avail=nm.clientWidth;if(avail<=0)return;cv.font=(cs.fontWeight||"800")+" "+base+"px "+cs.fontFamily;var fs=base,g=0,too=function(){var lh=parseFloat(getComputedStyle(nm).lineHeight)||base;return nm.getBoundingClientRect().height>lh*2.35||nm.scrollWidth>nm.clientWidth+1};while(too()&&fs>base*0.55&&g++<14){fs*=0.93;nm.style.fontSize=fs.toFixed(2)+"px"}})}catch(_e){}}function fitBNhook(){try{fitBN();setTimeout(fitBN,80);setTimeout(fitBN,500);if(!window.__fitHooked){window.__fitHooked=1;window.addEventListener("resize",function(){clearTimeout(window.__fitT);window.__fitT=setTimeout(fitBN,140)});if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){fitBN()})}}catch(_e){}}function KSFeaturedTitle(m){var d=new Date(m.date),now=new Date();return d.toDateString()===now.toDateString()?"ماتش اليوم":"ماتش "+d.toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"})}function MBF(a,mb,n,t){
n.classList.add("mbp");n.classList.add("mbp"+mb);
var lg=t[a.comp]||"",live="live"===a.status,
known=!isNaN(a.hs)&&!isNaN(a.as)&&"upcoming"!==a.status&&"pp"!==a.status;
if("8"===mb){
  var m8=O("div","mb-in mb8");
  var c8=O("div","mb8-col");
  var p8=O("span","mb8-pill"+(live?" is-live":""));
  p8.appendChild(O("i","mb8-dot"));p8.appendChild(O("span",null,live?"مباشر دلوقتي":(a.__fav?"ماتش فريقك المفضل":KSFeaturedTitle(a))));
  c8.appendChild(p8);
  c8.appendChild(O("span","mb8-lg",lg?lg+" · "+H(a.date):H(a.date)));
  var r8=O("div","mb8-score");
  var w1=O("span","mb8-tm"),x1=A(a.homeLogo,"mb8-logo");x1&&w1.appendChild(x1);w1.appendChild(O("span","mb8-nm",ar2(a.home)));
  var w2=O("span","mb8-tm"),x2=A(a.awayLogo,"mb8-logo");w2.appendChild(O("span","mb8-nm",ar2(a.away)));
  r8.appendChild(w1);r8.appendChild(O("b","mb8-n",live||known?String(a.hs)+" : "+String(a.as):"– : –"));r8.appendChild(w2);
  c8.appendChild(r8);
  m8.appendChild(c8);
  if(x2){var cr8=O("div","mb8-crests");cr8.appendChild(x2);m8.appendChild(cr8)};
  if(live){var mp8=String(a.minute||"").match(/\d+/g)||[],mn8=parseInt(mp8[0],10);if(mn8>0){var ms8=O("span","mb8-min");ms8.setAttribute("dir","ltr");ms8.appendChild(O("span","mb8-mnum",D(mn8)));if(/\+/.test(String(a.minute))&&mp8[1]){ms8.appendChild(O("span","mb8-mplus","+"));ms8.appendChild(O("span","mb8-mnum",D(parseInt(mp8[1],10))))}ms8.appendChild(O("span","mb8-map","'"));r8.querySelector(".mb8-n").appendChild(ms8)}}
  if(window.KSBV){try{window.KSBV(m8,c8,x1,x2,a,live,known)}catch(_b){try{var _cr=m8.querySelector(".mb8-crests");_cr&&(_cr.style.display="none");var _mn=m8.querySelector(".mb8-min");_mn&&_mn.parentNode&&_mn.parentNode.removeChild(_mn)}catch(_c){}}}
  m8.insertBefore(O("div","mb8-drift"),m8.firstChild);
  m8.appendChild(O("div","mb8-sweep"));m8.appendChild(O("div","mb8-flare"));
  try{var vis8=!0;var upd8=function(){m8.classList.toggle("mb8-paused",document.hidden||!vis8)},obs8=null;
   n._ksBannerCleanup=function(){document.removeEventListener("visibilitychange",upd8);if(obs8)obs8.disconnect()};
   if(typeof IntersectionObserver!=="undefined"){obs8=new IntersectionObserver(function(es){es.forEach(function(e){vis8=e.isIntersecting});upd8()},{threshold:.05});obs8.observe(m8)}
   document.addEventListener("visibilitychange",upd8);}catch(e){if(n._ksBannerCleanup)n._ksBannerCleanup();n._ksBannerCleanup=null}
  n.appendChild(m8);fitBNhook();return;
}
}
function U(e){var n=w.indexOf(e.comp);return n<0?999:n}function z(){return o}function X(e){o=e,q(),Y(!1)}function KSCardLiveMinute(m){
  var el=O("span","minute ks-live-minute"),raw=String(m.minute==null?"":m.minute).trim().replace(/[٠-٩۰-۹]/g,function(d){return String(d.charCodeAt(0)-(d.charCodeAt(0)>=1776?1776:1632))});
  var label=O("span","ks-live-label"),clock=O("span","ks-live-clock");
  if(/^(?:HT|half[ -]?time|ا|استراحة|بين الشوطين)$/i.test(raw)||/^(?:HT|half[ -]?time)$/i.test(String(m.detail||"").trim())){
    el.classList.add("ks-live-break");label.textContent="استراحة";clock.textContent="HT";
  }else{
    var dot=O("i","ks-live-dot");dot.setAttribute("aria-hidden","true");label.appendChild(dot);label.appendChild(O("span",null,"مباشر"));
    var match=/^(\d{1,3})(?:\s*['′’]?\s*\+\s*(\d{1,2}))?\s*(?:['′’]|:\d{2})?$/.exec(raw);
    if(match){clock.appendChild(O("span","ks-live-main",match[1]+(match[2]?"":"′")));if(match[2])clock.appendChild(O("sup","ks-live-extra","+"+match[2]+"′"))}
    else{el.classList.add("ks-live-no-clock");clock.hidden=true;}
  }
  clock.setAttribute("dir","ltr");el.appendChild(label);el.appendChild(clock);return el;
}
function KSGoalKey(m){return m.eid!=null&&String(m.eid)!==""?m.comp+"|espn|"+m.eid:m.comp+"|"+m.date+"|"+m.home+"|"+m.away}var KSActiveDay="",KSActiveRequest=null,KSShownDay="",KSTvRev=0;
function KSVerifiedTVMatch(m,rows,now,teamName){
 if(!m||!Number.isFinite(m.date)||!Array.isArray(rows)||!Number.isFinite(now))return null;
 var comp=m.comp==="egycap"?"egylc":m.comp;
 // Reviewed aliases scoped to the competition; do not use fuzzy or time-only matching.
 var aliases={
  "tur.1":[["Galatasaray","جالطة سراي","جالاتاسراي","جالطا سراي"],["Caykur Rizespor","Çaykur Rizespor","تشايكور ريزه سبور","ريزه سبور"]],
  "ger.1":[["Bayern Munich","بايرن ميونخ","بايرن ميونيخ"],["SC Paderborn 07","Paderborn","بادربورن"]],
  "esp.1":[["Alavés","Alaves","Deportivo Alavés","ديبورتيفو ألافيس","ألافيس"]],
  "ksa.1":[["Al Ahli","Al Ahli Jeddah","الأهلي","الأهلي السعودي"],["Al Qadsiah","القادسية"],["Al Kholood","الخلود"]],
  "egylc":[["ENPPI","الشرقية إنبي","إنبي"],["Petrojet","م.السـويس بتروجت","بتروجيت"],["Abu Qir Semad","Abu Qir Fertilizers","أبو قير للأسمدة"]]
 };
 function norm(v){return j(String(v||"").normalize("NFKD").replace(/\p{M}/gu,"")).toLowerCase()}
 function key(v){
  var raw=norm(v),mapped=norm(teamName(comp,String(v||"")));
  var group=(aliases[comp]||[]).find(function(g){return g.some(function(x){return norm(x)===raw||norm(x)===mapped})});
  return group?norm(group[0]):mapped;
 }
 var h=key(m.homeRaw||m.home),a=key(m.awayRaw||m.away);if(!h||!a||h===a)return null;
 var hits=rows.filter(function(r){
  if(!r||r.kick!==m.date||!Number.isFinite(r.fetchedAt)||r.fetchedAt>now+120000)return false;
  if(m.status==="ft"){if(Math.abs(r.fetchedAt-m.date)>72*3600000)return false}
  else if(now-r.fetchedAt>24*3600000)return false;
  return key(r.home)===h&&key(r.away)===a;
 });
 return hits.length===1?hits[0]:null;
}
function KSCardMetadata(m,rows,now,teamName){
 var r=KSVerifiedTVMatch(m,rows,now,teamName);
 function valid(v){return typeof v==="string"&&v.trim()&&v.length<=160&&!/[<>]/.test(v)&&!/^(unknown|tbd|غير محدد|لا يوجد)$/i.test(v.trim())?v.trim():null}
 return {venue:valid(m.venue)||valid(r&&r.venue),channel:valid(m.channel)||valid(r&&r.ch),commentator:valid(m.commentator)||valid(r&&r.cm)};
}
function KSTvLoad(){
 if(u&&Date.now()-c<3e5)return u;
 c=Date.now();var ctl=new AbortController(),timer=setTimeout(function(){ctl.abort()},7000);
 u=fetch("tv.json?ts="+c,{cache:"no-store",signal:ctl.signal}).then(function(e){if(!e.ok)throw new Error("http "+e.status);return e.json()}).then(function(e){l={},s={},L={},((d=e)&&d.matches||[]).forEach(function(e){var n=j(e.home),t=j(e.away);n&&t&&e.kick&&(l[n+"|"+t]=e,(s[n]=s[n]||[]).push(e),(L[t]=L[t]||[]).push(e))}),function(){h={};var e={};Object.keys(p).forEach(function(n){p[n].forEach(function(t){e[j(t)]=n})}),(d&&d.matches||[]).forEach(function(n){var t=e[j(n.lg)];t&&(h[t]=h[t]||[]).push(n)})}()}).then(function(){KSTvRev++;if(C&&!C.loading&&KSShownDay===n.dkey(Z(o)))KSRS(C,true)}).catch(function(){u=null;c=0}).finally(function(){clearTimeout(timer)});
 return u;
}
function KSRecoverDay(d,prior){
 var failed=Array.isArray(d.failed)?d.failed:[],seen=Object.create(null),matches=d.matches.slice();
 matches.forEach(function(m){seen[KSGoalKey(m)]=true});
 prior.matches.forEach(function(m){var k=KSGoalKey(m);if((failed.indexOf(m.comp)>=0||!failed.length&&!d.matches.length)&&!seen[k]){seen[k]=true;matches.push(m)}});
 return Object.assign({},d,{matches:matches,stale:!!d.stale||matches.length>d.matches.length});
}
function KSKeepFastState(current,prior){
 if(!current||!prior||!Array.isArray(current.matches)||!Array.isArray(prior.matches))return current;
 var now=Date.now(),lookup=new Map(prior.matches.map(function(m){return [KSGoalKey(m),m]}));
 return Object.assign({},current,{matches:current.matches.map(function(m){var p=lookup.get(KSGoalKey(m));if(!p||Math.abs(p.date-m.date)>300000||p.home!==m.home||p.away!==m.away)return m;return n.reconcileLive(p,m,now)})});
}
function Y(e){
 var day=Z(o),key=n.dkey(day),a=document.getElementById("dataStatus");
 if(KSActiveDay===key&&KSActiveRequest)return KSActiveRequest; if(document.getElementById("dayStrip").dataset.ksDay!==n.dkey(Z(0)))q();
 var t=++r,changed=KSShownDay!==key,prior=null,last=null,progressTimer=null,partialShown=false;
 KSActiveDay=key;
 if(changed||!e){
   prior=n.peekDay(day)||KSLDSNAP(day);
   if(prior){KSShownDay=key;KSRS(Object.assign({},prior,{loading:true}),true)}
   else if(changed){KSShownDay=key;KSRS({matches:[],errors:0,at:Date.now(),loading:true},true)}
   else if(C)prior=C;
 }else if(C&&KSShownDay===key)prior=C;
 a.textContent="بنحمّل الماتشات…";
 function valid(){return t===r&&key===n.dkey(Z(o))}
 function partial(p){
   if(!valid()||(prior&&prior.matches.length)||!p.matches.length||(last&&last.matches.length>p.matches.length))return;
   last=p;if(progressTimer)return;
   progressTimer=setTimeout(function(){progressTimer=null;if(valid()&&last){partialShown=true;KSShownDay=key;KSRS(C&&KSShownDay===key?KSKeepFastState(last,C):last,true)}},partialShown?500:120);
 }
 KSTvLoad();
 KSActiveRequest=n.loadDay(day,e,partial).then(function(d){
   if(progressTimer)clearTimeout(progressTimer);
   if(!valid())return;
   if(d.errors&&prior&&prior.matches.length){d=KSRecoverDay(d,prior);}if(prior)d=KSKeepFastState(d,prior);if(C&&KSShownDay===key)d=KSKeepFastState(d,C);
   KSShownDay=key;KSRS(d,true);if(window.KSGoalUpdate&&!d.stale)window.KSGoalUpdate(d.matches,KSGoalKey);if(o===0&&!d.loading&&!d.errors&&!document.hidden&&n.warmPrevious)n.warmPrevious(day);
 }).catch(function(){
   if(progressTimer)clearTimeout(progressTimer);
   if(valid()){if(C&&KSShownDay===key)R(Object.assign({},C,{loading:false,stale:true,errors:Math.max(1,C.errors||0)}));a.textContent="مقدرتش أجيب الداتا. جرّب تاني."}
 }).finally(function(){if(t===r){KSActiveRequest=null;KSActiveDay=""}});
 return KSActiveRequest;
}
var KSLS="";function KSSNAP(d){
 if(d.loading||d.stale||d.errors)return;
 try{
   var day=Z(o),key=n.dkey(day),prefix="ks_snap_v3:";
   localStorage.setItem(prefix+key,JSON.stringify({t:Date.now(),at:d.at,m:d.matches}));
   var keys=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf(prefix)===0)keys.push(k)}
   keys.sort();while(keys.length>31){var far=keys.reduce(function(a,b){return Math.abs(+a.slice(prefix.length)-+key)>Math.abs(+b.slice(prefix.length)-+key)?a:b});localStorage.removeItem(far);keys.splice(keys.indexOf(far),1)}
 }catch(_e){}
}
function KSLDSNAP(day){
 try{
   var key=n.dkey(day),today=n.dkey(new Date()),s=JSON.parse(localStorage.getItem("ks_snap_v3:"+key)||"null");
   var ttl=key<today?43200000:key===today?1800000:900000;
   if(!s||!Array.isArray(s.m)||!Number.isFinite(s.t)||Date.now()-s.t>ttl||Date.now()<s.t)return null;
   var f=new Date(day.getFullYear(),day.getMonth(),day.getDate()).getTime(),h=new Date(day.getFullYear(),day.getMonth(),day.getDate()+1).getTime();
   var matches=s.m.filter(function(m){return m&&typeof m.comp==="string"&&typeof m.home==="string"&&typeof m.away==="string"&&Number.isFinite(m.date)&&m.date>=f&&m.date<h}).map(function(m){return Object.assign({},m,{comp:m.comp==="egycap"?"egylc":m.comp,hs:m.hs==null?NaN:m.hs,as:m.as==null?NaN:m.as,ph:m.ph==null?NaN:m.ph,pa:m.pa==null?NaN:m.pa})});
   if(matches.length!==s.m.length)return null;if(n.uniqueFixtures)matches=n.uniqueFixtures(matches);
   return {matches:matches,errors:0,at:s.at||s.t};
 }catch(_e){return null}
}
function KSRS(d,sil){var fk="";try{fk=window.KSFAV?window.KSFAV.keys().join(","):""}catch(_f){}var sg=o+"|"+y+"|"+fk+"|"+KSTvRev+"|"+!!d.loading+"|"+!!d.stale+"|"+(d.errors||0)+"|"+(d.matches||[]).map(function(m){return[m.comp,m.eid,m.sourceId,m.home,m.away,m.homeLogo,m.awayLogo,m.leagueLogo,m.status,m.hs,m.as,m.ph,m.pa,m.date,m.minute,m.detail,m.venue,m.channel,m.commentator,m.referee,m.lineupRef].join("~")}).join(";");if(sil&&sg===KSLS&&C){C=d;var ds=document.getElementById("dataStatus");if(ds){var k=(d.loading?"بنحمّل باقي الماتشات…":(d.stale?"بيانات محفوظة · ":"")+(Number.isFinite(d.at)&&d.at>0?"آخر تحديث "+(new Date(d.at).toDateString()===new Date().toDateString()?H(d.at):new Date(d.at).toLocaleString("ar-EG",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}))+" · بتوقيتك":"آخر تحديث غير متاح"));d.errors&&(k+=" · تعذّر تحديث "+D(d.errors)+" بطولة");ds.textContent=k}return}KSLS=sg;try{KSSNAP(d)}catch(_ss){}var de=document.documentElement;if(sil){de.classList.add("ks-quiet");setTimeout(function(){de.classList.remove("ks-quiet")},1200)}R(d)}
function KSCompetitionGroups(comps){comps=Array.from(new Map(comps.map(function(cp){var id=cp.id==="egycap"?"egylc":cp.id;return [id,Object.assign({},cp,{id:id})]})).values());var groups=[["الدوريات المحلية",["egy","eng.1","esp.1","ita.1","ger.1","fra.1","ksa.1","tur.1","uae","usa.1"]],["البطولات القارية للأندية",["uefa.champions","caf.champions","caf.confed","uefa.europa","uefa.europa.conf","afc.champions","caf.supercup"]],["الكؤوس المحلية",["egycup","egysuper","egylc","eng.fa","esp.copa_del_rey","ita.coppa_italia","eng.league_cup","ksa.kings.cup"]],["بطولات المنتخبات",["fifa.world","caf.nations","uefa.euro","arab.cup","conmebol.america","afc.asian.cup","uefa.nations"]],["التصفيات الدولية",["fifa.worldq.caf","fifa.worldq.uefa","fifa.worldq.afc","fifa.worldq.conmebol"]],["المباريات الودية",["fifa.friendly"]]],byId=new Map(comps.map(function(cp){return [cp.id,cp]})),seen=new Set(),result=[];groups.forEach(function(g){var items=[];g[1].forEach(function(id){if(byId.has(id)&&!seen.has(id)){seen.add(id);items.push(byId.get(id))}});if(items.length)result.push({title:g[0],items:items})});var rest=[];comps.forEach(function(cp){if(!seen.has(cp.id)){seen.add(cp.id);rest.push(cp)}});if(rest.length)result.push({title:"بطولات أخرى",items:rest});return result} function KSNavView(e){if(e==="leagues"){var root=document.getElementById("leaguesRoot");if(root&&!root.childElementCount)KSCompetitionGroups(n.COMPS).forEach(function(g){var sec=O("section","league-category");var title=O("h3","fx-sec",g.title);sec.appendChild(title);g.items.forEach(function(cp){var b=O("button","fx-row");b.type="button";b.dataset.comp=cp.id;var ic=O("span","fx-ic"),lg=A(n.compLogo&&n.compLogo(cp.id),"logo");if(lg)ic.appendChild(lg);b.appendChild(ic);b.appendChild(O("span","fx-nm",cp.name));b.addEventListener("click",function(){Le(cp.id)});sec.appendChild(b)});root.appendChild(sec)})}if(e==="more"){var more=document.getElementById("moreRoot");if(more&&!more.childElementCount){var cmp=O("a","fx-row");cmp.href="#/compare";cmp.appendChild(O("span","fx-nm","مقارنة الفرق"));more.appendChild(cmp);var b=O("button","fx-row");b.type="button";b.appendChild(O("span","fx-nm","تغيير وضع العرض"));b.addEventListener("click",function(){var t=document.getElementById("themeBtn");if(t)t.click()});more.appendChild(b)}}}function Q(){var e=location.hash.replace("#/","")||"scores";var qi=e.indexOf("?");qi>=0&&(e=e.slice(0,qi));"analysis"===e&&(e="predict"),"match"===e&&(e="scores"),0===e.indexOf("news/")&&(e="news"),k[e]||(e="scores"),Object.keys(k).forEach(function(n){var t=document.getElementById(k[n]);t&&(t.hidden=n!==e)}),document.querySelectorAll("[data-nav]").forEach(function(n){var v=n.getAttribute("data-nav");(v===(e==="lockers"?"scores":e)||"leagues"===e&&"more"===v&&n.closest(".tabbar"))?n.setAttribute("aria-current","page"):n.removeAttribute("aria-current")}),KSNavView(e),window.scrollTo(0,0)}function ee(e){return fetch(e,{cache:"no-store"}).then(function(e){if(!e.ok)throw new Error("http "+e.status);return e.json()})}function ne(e,t,comp,id){if(comp&&n.teamLogoIn)return n.teamLogoIn(comp,e,t,id);var a=n.teamLogo?n.teamLogo(e):null;return a&&a!==n.UNKNOWN_LOGO?a:t||a||n.UNKNOWN_LOGO}function te(e){for(var t=0;t<n.COMPS.length;t++)if(n.COMPS[t].id===e)return n.COMPS[t];return null}function ae(){return M.tables?Promise.resolve(M.tables):ee("tables.json?b="+Math.floor(Date.now()/6e5)).then(function(e){return M.tables=e,e}).catch(function(){return null})}function ie(e,n){for(var t=e.stats||[],a=0;a<t.length;a++)if(t[a].name===n)return t[a].value;return null}function oe(e){return e&&e.logos&&e.logos[0]&&e.logos[0].href||null}function re(e){return M.s[e]||(M.s[e]=ee("https://site.web.api.espn.com/apis/site/v2/sports/soccer/"+e+"/statistics").then(KSWRAP(e,function(e){var t=e.stats||{};function a(e){for(var n in t)if(t[n]&&t[n].name===e)return t[n].leaders||[];return[]}function i(e,t){return e.slice(0,t).map(function(e){var t=e.athlete||{},a=t.team||{};return{name:t.displayName||t.shortName||"",team:n.team(a.displayName||a.name||""),logo:ne(a.displayName||a.name||"",oe(a),n._ksLogoComp,a.id),value:e.value}})}return{goals:i(a("goalsLeaders"),15),assists:i(a("assistsLeaders"),10)}})).catch(function(){return{goals:[],assists:[]}})),M.s[e]}function ar2(e){return window.KS_ARX&&window.KS_ARX[e]||e}function ssn(e){if(!e)return"";var d=String(e.displayName||""),m=d.match(/(\d{4})\s*[-–—]\s*(\d{2,4})/);if(m){var b=m[2];b.length>2&&(b=b.slice(2));return"موسم "+m[1]+"-"+b}var y=e.year||(d.match(/(\d{4})/)||[])[1];return y?"موسم "+y:(d||"")}function st(e){var u="https://site.api.espn.com/apis/v2/sports/soccer/"+e+"/standings";return ee(u).then(function(a){var s=a&&a.season||{},y=s.year,n=s.startDate?Date.parse(s.startDate):0,g=0;if(!y||!(n>Date.now()))return a;try{(a.children||[]).forEach(function(c){((c.standings||{}).entries||[]).forEach(function(x){(x.stats||[]).forEach(function(z){"gamesPlayed"===z.name&&+z.value>0&&(g=1)})})})}catch(_e){}return g?ee(u+"?season="+(y-1)).catch(function(){return a}):a})}function de(){return ee(N).then(function(e){if(!e||!e.standings||!e.standings.length)throw new Error("empty");return{leagues:{"caf.confed":e}}})}function le(){var e=document.getElementById("ksDash");return e||((e=O("div","dash-ov")).id="ksDash",e.hidden=!0,e.addEventListener("click",function(n){n.target===e&&se()}),document.body.appendChild(e),document.addEventListener("keydown",function(e){"Escape"===e.key&&se()}),e)}function se(e){var n=document.getElementById("ksDash");if(n&&(n.hidden=!0),document.body.classList.remove("dash-open"),!0!==e&&history.state&&history.state.ksDash)try{history.back()}catch(e){}}function Le(e){if(e==="egycap")e="egylc";if(te(e)){if(S=e,_="table",KSCompDay=0,le().hidden=!1,document.body.classList.add("dash-open"),!history.state||!history.state.ksDash)try{history.pushState({ksDash:1},"")}catch(e){}if(he(),clearInterval(B),"caf.confed"===e){var n="";B=setInterval(function(){var e=document.getElementById("ksDash");e&&!e.hidden&&"caf.confed"===S?de().then(function(e){var t=JSON.stringify(e.leagues["caf.confed"].standings)+JSON.stringify(e.leagues["caf.confed"].scorers);n&&t!==n&&he(),n=t}).catch(function(){}):clearInterval(B)},5e3)}}}try{window.KSDASH=Le}catch(_d){}function ce(e){return null==e?"—":String(Math.round(Number(e)))}function ue(e,n,label){var t=O("table","dash-table dash-scorers"),a=O("thead"),i=O("tr");["#","اللاعب","الفريق",label||"أهداف"].forEach(function(e,n){i.appendChild(O("th",1===n?"d-team":null,e))}),n&&i.appendChild(O("th",null,"أسيست")),a.appendChild(i),t.appendChild(a);var o=O("tbody");return e.forEach(function(e,t){var a=O("tr");a.appendChild(O("td","d-rank",String(t+1)));var i=O("td","d-team"),r=A(e.photo||e.logo,"logo");r&&i.appendChild(r),i.appendChild(O("span",null,e.name)),a.appendChild(i),a.appendChild(O("td","d-team",e.team)),a.appendChild(O("td","d-pts",ce(e.value))),n&&a.appendChild(O("td",null,ce(e.assists))),o.appendChild(a)}),t.appendChild(o),t}function pe(e){return O("p","dash-empty",e)}
var KSCompDay=0;
function KSCompTabs(cp){return [["table",cp.cup?"الترتيب والمجموعات":"الترتيب"],["matches","المباريات"],["scorers","الهدافون"],["assists","صناع الأهداف"],["teams","الفرق"],["stats","الإحصائيات"],["highlights","الملخصات"],["ratings","أفضل اللاعبين"],["history","سجل الأبطال"]]}
function KSCompDayPanel(host,comp,tab,token){
 var strip=O("div","pd-days"),date=Z(KSCompDay),key=n.dkey(date);
 function button(label,delta){var b=O("button","pd-day",label);b.type="button";b.disabled=KSCompDay+delta< -30||KSCompDay+delta>30;b.addEventListener("click",function(){KSCompDay+=delta;he()});strip.appendChild(b)}
 host.textContent="";button("السابق",-1);var today=O("button","pd-day",date.toLocaleDateString("ar-EG",{weekday:"short",day:"numeric",month:"short"}));today.type="button";today.setAttribute("aria-label","العودة لليوم");today.addEventListener("click",function(){KSCompDay=0;he()});strip.appendChild(today);button("التالي",1);host.appendChild(strip);
 var pick=O("input","fav-in");pick.type="date";function iso(d){var k=n.dkey(d);return k.slice(0,4)+"-"+k.slice(4,6)+"-"+k.slice(6,8)}pick.value=iso(date);pick.min=iso(Z(-30));pick.max=iso(Z(30));pick.setAttribute("aria-label","اختر يوم المباريات");pick.addEventListener("change",function(){var v=pick.value;for(var i=-30;i<=30;i++)if(iso(Z(i))===v){KSCompDay=i;he();break}});host.appendChild(pick);
 var list=O("div","pd-list");host.appendChild(list);list.appendChild(O("p","dash-load","بنحمّل مباريات البطولة…"));
 function valid(){return token===I&&host.isConnected&&!le().hidden}
 function render(result){if(!valid())return;list.textContent="";var rows=(result.matches||[]).filter(function(m){return m.comp===comp&&n.dkey(new Date(m.date))===key&&m.status!=="notneeded"});var partial=!!result.loading||(Array.isArray(result.failed)?result.failed.indexOf(comp)>=0:!!result.errors)||!!result.stale;if(tab==="highlights")rows=rows.filter(function(m){return m.status==="ft"&&Number.isInteger(m.hs)&&m.hs>=0&&Number.isInteger(m.as)&&m.as>=0});if(partial)list.appendChild(O("p","dash-note","البيانات المعروضة قد تكون غير مكتملة أو محفوظة من آخر تحديث."));if(!rows.length){list.appendChild(pe(partial?"لا توجد بيانات مؤكدة لهذا اليوم حتى الآن.":tab==="highlights"?"لا توجد مباريات منتهية لهذا اليوم.":"لا توجد مباريات معلنة لهذا اليوم."));return}rows.sort(function(a,b){return a.date-b.date}).forEach(function(m){if(tab==="highlights"&&window.KSHighlightCard){list.appendChild(window.KSHighlightCard(m));return}var card=O("article","pd-card"),head=O("div","pd-head"),teams=O("div","pd-teams");head.appendChild(O("span","pd-comp",te(comp).name));head.appendChild(O("span","pd-time",(m.status==="timeTbd"?"":H(m.date)+" · ")+(m.status==="ft"?"انتهت":m.status==="live"?"مباشر":n.statusLabel(m.status)||"لم تبدأ")));card.appendChild(head);function side(name,logo,cls,id){var box=O("div","pd-side"+(cls?" "+cls:"")),img=A(logo,"logo");if(img)box.appendChild(img);var nm=O("span",null,name),href=KSTeamHref(comp,id);if(href){var ln=O("a","tm-link");ln.href=href;ln.style.color="inherit";ln.style.textDecoration="none";ln.appendChild(nm);box.appendChild(ln)}else box.appendChild(nm);return box}teams.appendChild(side(m.home,m.homeLogo,null,m.homeId));teams.appendChild(O("div","pd-mid",(m.status==="ft"||m.status==="live")&&Number.isInteger(m.hs)&&Number.isInteger(m.as)?m.hs+" - "+m.as:n.statusLabel(m.status)||H(m.date)));teams.appendChild(side(m.away,m.awayLogo,"away",m.awayId));card.appendChild(teams);var penalty=n.penaltyLabel(m);if(penalty)card.appendChild(O("p","dash-note",penalty));list.appendChild(card)})}
 var cached=n.peekDay(date);if(cached)render(cached);n.loadDay(date,false).then(render).catch(function(){if(valid()&&!cached){list.textContent="";list.appendChild(pe("تعذر تحميل بيانات اليوم. اختر يومًا آخر أو أعد فتح القسم."))}});
}
function KSCompExtra(host,data,tab){
 if(data.season)host.appendChild(O("p","dash-season",data.season));
 if(tab==="scorers"||tab==="assists"){var rows=tab==="scorers"?data.goals:data.assists;if(tab==="assists"&&!rows.length&&data.goals.some(function(p){return p.assists!=null&&p.assists!==""&&Number.isFinite(Number(p.assists))})){rows=data.goals.filter(function(p){return p.assists!=null&&p.assists!==""&&Number.isFinite(Number(p.assists))}).map(function(p){return Object.assign({},p,{value:p.assists})}).sort(function(a,b){return b.value-a.value});host.appendChild(O("p","dash-note","التمريرات الحاسمة للاعبين الموجودين في قائمة الهدافين فقط، وليست ترتيبًا كاملًا للبطولة."))}if(rows.length)host.appendChild(ue(rows,false,tab==="assists"?"تمريرات حاسمة":"أهداف"));else host.appendChild(pe("المصدر لا يوفر بيانات مؤكدة لهذا القسم."));return}
 var groups=data.groups||[],rows=[],seen=new Set();groups.forEach(function(g){g.rows.forEach(function(r){if(r.name&&!seen.has(r.name)){seen.add(r.name);rows.push(r)}})});
 if(tab==="teams"){
  var pl=KSTeamList(S);
  if(pl===null)KSTeamLoad().then(function(){he()});
  else if(pl.length){
   host.appendChild(O("p","dash-note","اضغط على أي فريق لتفتح صفحته: مبارياته ونتائجه المسجلة."));
   pl.forEach(function(t){var a=document.createElement("a");a.className="fx-row";a.href="/team/"+encodeURIComponent(S+"-"+t[0])+"/";var ic=O("span","fx-ic");if(t[2]){var im=A(t[2],"logo");if(im)ic.appendChild(im)}a.appendChild(ic);a.appendChild(O("span","fx-nm",t[1]));host.appendChild(a)});
  }
  if(rows.length){host.appendChild(O("p","dash-note","الفرق الموجودة في جداول المرحلة المتاحة من المصدر، وليست بالضرورة كل المشاركين في البطولة."));rows.forEach(function(r){var b=O("div","fx-row"),ic=O("span","fx-ic"),im=A(r.logo,"logo");if(im)ic.appendChild(im);b.appendChild(ic);b.appendChild(O("span","fx-nm",r.name));host.appendChild(b)})}
  return}
 if(data.sstart>Date.now()||!rows.length){host.appendChild(pe("لا تتوفر بيانات ترتيب مؤكدة لاستخراج هذا القسم."));return}
 var current=C&&C.matches?C.matches.filter(function(m){return m.comp===S}):[],names=new Set(current.flatMap(function(m){return [m.home,m.away]}));if(names.size>=2&&!rows.some(function(r){return names.has(r.name)})){host.appendChild(pe("بيانات الموسم المتاحة لا تطابق الفرق الحالية."));return}
 if(tab==="stats"){host.appendChild(O("p","dash-note","إحصائيات مشتقة فقط من جداول المرحلة المتاحة؛ لا تمثل بالضرورة الموسم بالكامل."));var all=groups.flatMap(function(g){return g.rows});if(all.length!==rows.length){host.appendChild(pe("توجد مراحل متداخلة؛ لا يمكن جمع الإحصائيات دون تكرار."));return}function sum(field){return rows.every(function(r){return r[field]!=null&&r[field]!==""&&Number.isInteger(Number(r[field]))&&Number(r[field])>=0})?rows.reduce(function(s,r){return s+Number(r[field])},0):null}var played=sum("played"),gf=sum("gf"),ga=sum("ga");W(host,"الفرق في الجدول",rows.length);if(played!==null&&played%2===0){W(host,"المباريات المحتسبة في الجدول",String(played/2));}if(gf!==null&&ga!==null&&gf===ga)W(host,"الأهداف المحتسبة في الجدول",String(gf));if(played!==null&&played>0&&played%2===0&&gf!==null&&gf===ga)W(host,"متوسط الأهداف للمباراة",(gf/(played/2)).toFixed(2));}
}

var KSProviderCache=Object.create(null);
function KSCompProvider(host,comp,tab,token,append){
 if(comp==="fifa.friendly"){if(!append)host.appendChild(pe(tab==="history"?"المباريات الودية لا تتوج بطلاً.":"لا يوفر المصدر تقييمات مجمعة للمباريات الودية."));return}
 if(comp==="uefa.nations"){
  if(tab==="history"){KSCompProvider(host,"uefa.nations.a",tab,token,append);return}
  ["a","b","c","d"].forEach(function(level){var group=O("section","dash-provider-division");group.appendChild(O("h3","dash-gname","المستوى "+level.toUpperCase()));host.appendChild(group);KSCompProvider(group,"uefa.nations."+level,tab,token,false)});return
 }

 var supported=({"eng.1":47,"egy":519,"esp.1":87,"ita.1":55,"ger.1":54,"fra.1":53,"ksa.1":536,"uefa.champions":42,"uefa.europa":73,"uefa.europa.conf":10216,"usa.1":130,"afc.champions":525,"caf.champions":526,"caf.confed":9468,"caf.supercup":9467,"egycup":9941,"egysuper":10314,"eng.fa":132,"esp.copa_del_rey":138,"ita.coppa_italia":141,"ksa.kings.cup":9942,"fifa.world":77,"caf.nations":289,"uefa.euro":50,"afc.asian.cup":290,"conmebol.america":44,"uae":538,"eng.league_cup":133,"fifa.worldq.caf":10196,"fifa.worldq.uefa":10195,"fifa.worldq.afc":10197,"fifa.worldq.conmebol":10199,"arab.cup":10242,"egylc":10270,"tur.1":71,"uefa.nations.a":9806,"uefa.nations.b":9807,"uefa.nations.c":9808,"uefa.nations.d":9809})[comp]||null;
 if(!supported){if(!append)host.appendChild(pe("بيانات هذا القسم غير متاحة لهذه البطولة حاليًا."));return}
 var section=O("section","dash-provider"),notice=O("p","dash-load","بنحمّل البيانات الإضافية…");section.appendChild(notice);host.appendChild(section);
 var cached=KSProviderCache[comp],now=Date.now(),validSeason=function(v){return typeof v==="string"&&/^(?:[0-9]{4}\/[0-9]{4}|[0-9]{4}(?: [\p{L}\p{M} .,'’/-]{1,80})?)$/u.test(v)};
 if(!cached||now-cached.at>300000){var ctl=new AbortController(),timer=setTimeout(function(){ctl.abort()},5000);cached=KSProviderCache[comp]={at:now,p:fetch("provider-data/"+comp+".json",{cache:"no-store",signal:ctl.signal}).then(function(r){if(!r.ok)throw Error("unavailable");return r.json()}).then(function(d){if(d.source!=="FotMob"||d.competition!==comp||d.providerId!==supported||!validSeason(d.season)||!Number.isFinite(d.at)||d.at>Date.now()+120000)throw Error("invalid identity");return d}).catch(function(){delete KSProviderCache[comp];return null}).finally(function(){clearTimeout(timer)})}}
 cached.p.then(function(d){if(token!==I||!section.isConnected||le().hidden)return;section.textContent="";if(!d){section.appendChild(pe("البيانات الإضافية غير متاحة حاليًا."));return}
 var snapshot=d,select=null,seenSeasons=new Set([d.season]),editions=[d];(Array.isArray(d.past)?d.past:[d.previous]).forEach(function(prev){if(prev&&prev.source==="FotMob"&&prev.competition===comp&&prev.providerId===supported&&validSeason(prev.season)&&!seenSeasons.has(prev.season)&&Number.isFinite(prev.at)&&prev.at<=Date.now()+120000){seenSeasons.add(prev.season);editions.push(prev)}});if((tab==="ratings"||tab==="stats")&&editions.length>1){select=O("select","fav-in");select.setAttribute("aria-label","اختيار الموسم");editions.forEach(function(v){var option=O("option",null,v.season);option.value=v.season;select.appendChild(option)});section.appendChild(select)}var body=O("div","dash-provider-body");section.appendChild(body);function paint(v){body.textContent="";body.appendChild(O("p","dash-season","موسم "+v.season+" · آخر تحديث "+new Date(v.at).toLocaleString("ar-EG")));
 if(Date.now()-v.at>86400000)body.appendChild(O("p","dash-note","بيانات محفوظة من آخر تحديث وليست مباشرة."));
 function row(label,value){var x=O("div","fact");x.appendChild(O("span",null,label));x.appendChild(O("b",null,String(value)));body.appendChild(x)}
 if(tab==="ratings"){var rows=(Array.isArray(v.ratings)?v.ratings:[]).filter(function(p){return p&&typeof p.name==="string"&&Number.isFinite(p.value)&&p.value>=0&&p.value<=10});if(!rows.length){body.appendChild(pe("لا توجد تقييمات مؤكدة."));return}body.appendChild(O("p","dash-note","أفضل اللاعبين حسب التقييم المتاح من المصدر · "+rows.length+" لاعب."));rows.forEach(function(p){row(p.name+(p.team?" · "+p.team:""),p.value.toFixed(2))});var tw=v.totw;if(tw&&typeof tw.round==="string"&&Array.isArray(tw.players)&&tw.players.length===11&&tw.players.every(function(p){return p&&typeof p.name==="string"&&typeof p.team==="string"&&Number.isFinite(p.rating)&&p.rating>0&&p.rating<=10})){body.appendChild(O("h3","dash-gname","تشكيلة الجولة · "+tw.round));if(Number.isFinite(tw.at))body.appendChild(O("p","dash-note","آخر تحقق للتشكيلة: "+new Date(tw.at).toLocaleString("ar-EG")));tw.players.forEach(function(p){row(p.name+" · "+p.team,p.rating.toFixed(1))})}else if(v.hasTotw)body.appendChild(O("p","dash-note","لا توجد تشكيلة جولة مؤكدة محفوظة حاليًا."));}
 if(tab==="stats"){body.appendChild(O("div","dash-gname","متصدرو إحصائيات الفرق"));var rows=(Array.isArray(v.stats)?v.stats:[]).filter(function(p){return p&&typeof p.label==="string"&&typeof p.team==="string"&&Number.isFinite(p.value)&&p.value>=0});if(!rows.length)body.appendChild(pe("لا توجد إحصائيات إضافية مؤكدة."));rows.forEach(function(p){row(p.label+" · "+p.team,p.value)});}
 if(tab==="history"){var rows=(Array.isArray(v.history)?v.history:[]).filter(function(p){return p&&typeof p.winner==="string"&&validSeason(p.season)});if(!rows.length)body.appendChild(pe("سجل الأبطال غير متاح."));rows.forEach(function(p){row(p.season,p.winner)});if(Array.isArray(v.availableSeasons)&&v.availableSeasons.length)body.appendChild(O("p","dash-note","المواسم المتاحة لدى المصدر: "+v.availableSeasons.filter(validSeason).join("، ")+" · يمكن اختيار المواسم السابقة المحفوظة في قسم التقييمات والإحصائيات."));}}paint(snapshot);if(select)select.addEventListener("change",function(){paint(editions.find(function(v){return v.season===select.value})||snapshot)});
 });
}
function he(){var e=le(),t=te(S),a=n.compLogo&&n.compLogo(S)||n.UNKNOWN_LOGO;e.innerHTML="";var i=O("div","dash");i.setAttribute("role","dialog"),i.setAttribute("aria-modal","true"),i.setAttribute("aria-label",t.name);var o=O("div","dash-head"),r=A(a,"logo dash-logo");r&&o.appendChild(r),o.appendChild(O("h2","dash-title",t.name));var d=O("button","dash-x","✕");d.type="button",d.setAttribute("aria-label","قفل"),d.addEventListener("click",se),o.appendChild(d),i.appendChild(o);var l=O("div","dash-tabs dash-comp-tabs");KSCompTabs(t).forEach(function(e){var n=O("button","dash-tab"+(_===e[0]?" on":""),e[1]);n.type="button",n.dataset.compTab=e[0],n.setAttribute("aria-pressed",_===e[0]?"true":"false"),n.addEventListener("click",function(){_=e[0],he()}),l.appendChild(n)}),i.appendChild(l);var s=O("div","dash-body");s.appendChild(O("p","dash-load","بنجيب الداتا…")),i.appendChild(s),e.appendChild(i);var L=++I;if(S==="fifa.friendly"&&_==="table"){s.textContent="";s.appendChild(pe("المباريات الودية ليست دوريًا ولا يوجد لها جدول ترتيب."));return}if(_==="matches"||_==="highlights"){KSCompDayPanel(s,S,_,L);return}if(_==="ratings"||_==="history"){s.textContent="";KSCompProvider(s,S,_,L,false);return}(function(e){var t,a=te(e);return"egy"===e||"caf.confed"===e?function(e){return("caf.confed"===e?de().catch(function(){return ae()}):ae()).then(function(t){var a=t&&t.leagues&&t.leagues[e];return a?{groups:(a.standings||[]).map(function(e){return{name:e.name,rows:(e.rows||[]).map(function(e){return{rank:e.rank,name:n.team(e.team),logo:ne(e.team,e.logo),played:e.played,win:e.win,draw:e.draw,lose:e.lose,gf:e.gf,ga:e.ga,gd:e.gd,points:e.points}})}}).filter(function(e){return e.rows.length}),season:"wikipedia"===a.source?(a.season?a.season+" · ":"")+"المصدر: ويكيبيديا (CC BY-SA)":(a.season?"موسم "+a.season:""),goals:(a.scorers||[]).map(function(e){return{name:e.player,team:n.team(e.team),logo:ne(e.team,e.logo),photo:e.photo||null,value:e.goals,assists:e.assists}}),assists:[]}:{groups:[],goals:[],assists:[]}}).catch(function(){return{groups:[],season:"",goals:[],assists:[]}})}(e):a&&a.src?Promise.resolve({groups:[],goals:[],assists:[]}):Promise.all([(t=e,M.t[t]||(M.t[t]=st(t).then(KSWRAP(t,function(e){var t=(e.children||[]).map(function(e){var t=((e.standings||{}).entries||[]).map(function(e){var t=e.team||{};return{rank:ie(e,"rank"),name:ar2(n.team(t.displayName||t.name||"")),logo:ne(t.displayName||t.name||"",oe(t),n._ksLogoComp,t.id),played:ie(e,"gamesPlayed"),win:ie(e,"wins"),draw:ie(e,"ties"),lose:ie(e,"losses"),gf:ie(e,"pointsFor"),ga:ie(e,"pointsAgainst"),gd:ie(e,"pointDifferential"),points:ie(e,"points")}}),a=String(e.name||"").replace(/^\d{4}(\s*-\s*\d{2,4})?\s*/,"").trim(),i=a.lastIndexOf(" - ");return i>0&&(a=a.slice(i+3)),{name:a,rows:t}});return(t=t.filter(function(e){return e.rows.length})).forEach(function(e){e.rows.sort(function(e,n){var t=null==e.rank?999:e.rank,a=null==n.rank?999:n.rank;if(t!==a)return t-a;var i=null==e.points?-1:e.points,o=null==n.points?-1:n.points;return i!==o?o-i:(null==n.gd?0:n.gd)-(null==e.gd?0:e.gd)})}),{groups:t,season:ssn(e.season),sstart:e.season&&e.season.startDate?Date.parse(e.season.startDate)||0:0}})).catch(function(){return{groups:[],season:""}})),M.t[t]),re(e)]).then(function(e){return{groups:e[0].groups,season:e[0].season,sstart:e[0].sstart,goals:e[1].goals,assists:e[1].assists}})})(S).catch(function(){return{groups:[],goals:[],assists:[]}}).then(function(e){var n,t,a,i,o;if(L===I&&s.isConnected&&!le().hidden)if(s.innerHTML="",_!=="table"){KSCompExtra(s,e,_);if(_==="stats")KSCompProvider(s,S,_,L,true)}else if("table"===_)if(e.season&&s.appendChild(O("p","dash-season",e.season)),e.groups.length){var r=(n=S,t={},C&&C.matches?(C.matches.forEach(function(e){e.comp===n&&(e.home&&(t[e.home]=1),e.away&&(t[e.away]=1))}),t):t),d=[],l=0;if(e.groups.forEach(function(e){e.rows.forEach(function(e){d.push(e.name),r[e.name]&&l++})}),(e.sstart>Date.now()))s.appendChild(O("p","dash-note","الموسم لسه ما بدأش، الترتيب فاضي."));else if(Object.keys(r).length>=2&&d.length&&0===l)s.appendChild(O("p","dash-note","المصدر لسه بيعرض جدول الموسم اللي فات، والأرقام دي مش بتاعة الموسم الحالي — مش هنعرضها."));else{var c=0;e.groups.forEach(function(e){e.rows.forEach(function(e){c+=Number(e.played)||0})}),c||s.appendChild(O("p","dash-note","الموسم لسه ما بدأش، الترتيب فاضي.")),s.appendChild((a=e.groups,i=O("div","dash-tables"),o=a.length>1,a.forEach(function(e){o&&i.appendChild(O("div","dash-gname",e.name));var n=O("table","dash-table"),t=O("thead"),a=O("tr");["#","الفريق","لعب","ف","ت","خ","له : عليه","نقاط"].forEach(function(e,n){var t=O("th",1===n?"d-team":null,e);6===n&&t.classList.add("th-goals");a.appendChild(t)}),t.appendChild(a),n.appendChild(t);var r=O("tbody");e.rows.forEach(function(e){var n=O("tr");n.appendChild(O("td","d-rank",ce(e.rank))),n.appendChild(function(e){var n=O("td","d-team"),t=A(e.logo,"logo");return t&&n.appendChild(t),n.appendChild(O("span",null,e.name)),n}(e)),n.appendChild(O("td",null,ce(e.played))),n.appendChild(O("td",null,ce(e.win))),n.appendChild(O("td",null,ce(e.draw))),n.appendChild(O("td",null,ce(e.lose))),n.appendChild(O("td","d-gf",ce(e.gf)+"-"+ce(e.ga))),n.appendChild(O("td","d-pts",ce(e.points))),r.appendChild(n)}),n.appendChild(r),i.appendChild(n)}),i))}}else s.appendChild(pe("المصدر مش بيوفر ترتيب للبطولة دي."));})}}(),function(){function e(e){return e&&e.closest&&e.closest("input,textarea,select,[contenteditable='true']")}document.addEventListener("contextmenu",function(n){e(n.target)||n.preventDefault()}),document.addEventListener("dragstart",function(n){e(n.target)||n.preventDefault()})}();

/* smart=1 preview: Smart Glow, Smart Countdown, Smart Alert (bell), Smart Goal */
(function(){
  if(/[?&]smart=0\b/.test(location.search))return;
  var D8=function(e){return String(e).replace(/[0-9]/g,function(d){return "٠١٢٣٤٥٦٧٨٩"[+d]})};
  var alerts={};try{alerts=JSON.parse(localStorage.getItem("ks_alert")||"{}")||{}}catch(e){alerts={}}
  var save=function(){try{localStorage.setItem("ks_alert",JSON.stringify(alerts))}catch(e){}};
  var prev=Object.create(null),audio=null;
  function rows(){return [].slice.call(document.querySelectorAll(".match-row[data-k]"))}
  function unlockAudio(){
    try {
      var C=window.AudioContext||window.webkitAudioContext;if(!C)return;
      if(!audio||audio.state==="closed")audio=new C();
      if(audio.state!=="running"&&audio.resume)audio.resume().catch(function(){});
    }catch(e){}
  }
  // iOS/Safari may require a trusted gesture before Web Audio can play.
  document.addEventListener("pointerup",unlockAudio,{passive:true});
  document.addEventListener("click",unlockAudio,{passive:true});
  document.addEventListener("keydown",unlockAudio);
  function beep(){
    var P=window.KSPREFS;if(P&&(!P.sound()||!P.goals()))return;
    /* النغمة الافتراضية (classic) والصوت العادي بيكملوا في الكود الأصلي تحت من غير أي تغيير */
    if(P&&P.play&&(P.tone()!=="classic"||P.vol()!=="normal")){try{if(audio&&audio.state==="running")P.play(audio)}catch(e){}return}
    try{if(!audio||audio.state!=="running")return;var o=audio.createOscillator(),g=audio.createGain();o.type="sine";o.frequency.value=680;g.gain.value=.07;o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.3);o.onended=function(){try{o.disconnect();g.disconnect()}catch(e){}}}catch(e){}
  }
  function goal(row,side){
    if(!row)return;
    row.classList.remove("ks-goal-h","ks-goal-a");
    row.classList.add(side==="h"?"ks-goal-h":"ks-goal-a");
    var w=row;
    var old=w.querySelector(".ks-goal-word");if(old&&old.parentNode)old.parentNode.removeChild(old);
    var g=document.createElement("span");g.className="ks-goal-word";g.textContent="GOAL";
    w.appendChild(g);
    beep();
    clearTimeout(row._ksGoalTimer);
    row._ksGoalTimer=setTimeout(function(){row.classList.remove("ks-goal-h","ks-goal-a");if(g.parentNode)g.parentNode.removeChild(g);row._ksGoalTimer=null},4200);
  }
  function notify(txt,tag){
    var P=window.KSPREFS;if(P&&!P.goals())return;
    if(!("Notification" in window)||Notification.permission!=="granted")return;
    if(P&&P.show){P.show(txt,tag);return}
    try{new Notification("كورهسطين",{body:txt})}catch(e){}
  }
  function check(matches,keyOf){
    var visible=Object.create(null);
    rows().forEach(function(r){if(r.dataset.gk)visible[r.dataset.gk]=r;});
    (matches||[]).forEach(function(m){
      if(!m||!Number.isFinite(m.date))return;
      var key=keyOf(m),p=prev[key],st=m.status;
      var valid=Number.isInteger(m.hs)&&m.hs>=0&&Number.isInteger(m.as)&&m.as>=0;
      if(st==="upcoming"){
        if(!p)prev[key]={h:0,a:0,actualH:0,actualA:0,ids:[],seen:[],st:st,date:m.date};
        return;
      }
      if(!valid||(st!=="live"&&st!=="ft"))return;
      // First observed live/final result is a baseline, not a goal.
      var ids=Array.isArray(m.goalIds)?m.goalIds:null;
      if(!p){prev[key]={h:m.hs,a:m.as,actualH:m.hs,actualA:m.as,ids:ids,seen:ids?ids.slice():[],st:st,date:m.date};return;}
      var upH=m.hs>p.h,upA=m.as>p.a,seen=p.seen||[],oldIds=p.ids,removed=false;
      // Compare only complete, score-consistent event lists. Otherwise retain the score high-water fallback.
      if(ids&&oldIds){
        var fresh=ids.filter(function(id){return seen.indexOf(id)<0;});
        upH=fresh.some(function(id){return id.indexOf("h:")===0});
        upA=fresh.some(function(id){return id.indexOf("a:")===0});
        removed=oldIds.some(function(id){return ids.indexOf(id)<0})&&(m.hs<p.actualH||m.as<p.actualA);
      }
      if(ids)ids.forEach(function(id){if(seen.indexOf(id)<0)seen.push(id)});
      prev[key]={h:Math.max(p.h,m.hs),a:Math.max(p.a,m.as),actualH:m.hs,actualA:m.as,ids:ids,seen:seen,st:st,date:m.date};
      if(document.hidden||!(st==="live"||(st==="ft"&&p.st==="live")))return;
      var row=visible[key],side=upH?"h":"a",k=m.home+"|"+m.away,al=alerts[k]||(window.KSPREFS&&window.KSPREFS.teamAlert(m.home,m.away));
      if(removed&&al)notify("تم تعديل النتيجة: "+m.home+" "+m.hs+" - "+m.as+" "+m.away,"ks-"+key);
      if(!(upH||upA))return;
      if(row)goal(row,side);
      else if(al)beep();
      if(al)notify(side==="h"?m.home+" "+m.hs+" - "+m.as+" "+m.away:m.away+" "+m.as+" - "+m.hs+" "+m.home,"ks-"+key);
    });
    var cutoff=Date.now()-14*86400000;
    Object.keys(prev).forEach(function(k){if(prev[k].date<cutoff)delete prev[k];});
  }
  // Keep the scoreboard responsive: detail lookups run only for active, changed or unverified matches.
  var goalWork=Object.create(null);
  function updateGoals(matches,keyOf){
    (matches||[]).forEach(function(m){
      if(!m||!Number.isFinite(m.date))return;
      var key=keyOf(m),p=prev[key],old=goalWork[key],sig=[m.status,m.hs,m.as].join("|"),now=Date.now();
      if(m.status!=="live"&&!(m.status==="ft"&&p&&p.st==="live")){
        if(old)delete goalWork[key];check([m],keyOf);return;
      }
      if(!Number.isInteger(m.hs)||!Number.isInteger(m.as)||m.hs<0||m.as<0)return;
      if(old&&old.sig===sig&&old.pending)return;
      if(Array.isArray(m.goalIds)){if(old)delete goalWork[key];check([m],keyOf);return;}
      if(!window.KS_LIVE||!window.KS_LIVE.goalDetails||m.source!=="espn"){check([m],keyOf);return;}
      if(old&&old.sig===sig&&now-old.at<15000)return;
      if(p&&p.actualH===m.hs&&p.actualA===m.as&&p.ids&&p.st===m.status)return;
      var work={sig:sig,at:now,date:m.date,pending:true};goalWork[key]=work;
      var copy=Object.assign({},m);
      window.KS_LIVE.goalDetails(copy).then(function(ids){
        if(goalWork[key]!==work)return;
        work.pending=false;copy.goalIds=ids;check([copy],keyOf);
      }).catch(function(){
        if(goalWork[key]!==work)return;
        work.pending=false;check([copy],keyOf);
      });
    });
    var cutoff=Date.now()-14*86400000;
    Object.keys(goalWork).forEach(function(k){if(goalWork[k].date<cutoff)delete goalWork[k]});
  }
  window.KSGoalUpdate=updateGoals;
  function tick(){
    var now=Date.now();
    rows().forEach(function(r){
      var c=r.querySelector(".ks-cd");if(!c)return;
      var d=Number(r.dataset.d)-now;
      if(!(d>0)){c.textContent="";return}
      var m=Math.floor(d/60000),s=Math.floor(d/1000)%60;
      if(m>=60){var _h=Math.floor(m/60),_mm=m%60;c.textContent="باقي "+D8(_h)+"س "+D8(_mm)+"د";}
      else c.textContent="باقي "+D8(m)+":"+(s<10?"٠":"")+D8(s);
    });
  }
  function decorate(){
    rows().forEach(function(r){
      if(!r.dataset.ksb){
        r.dataset.ksb="1";
        var b=document.createElement("button");
        b.type="button";b.className="ks-bell"+(alerts[r.dataset.k]?" on":"");b.textContent="🔔";
        b.setAttribute("aria-label","تنبيه لما النتيجة تتغير");
        b.addEventListener("click",function(ev){
          ev.preventDefault();ev.stopPropagation();
          var k=r.dataset.k;
          if(alerts[k]){delete alerts[k];b.classList.remove("on");save();return}
          if("Notification" in window&&Notification.permission==="default"){
            Notification.requestPermission().then(function(p){if(p==="granted"){alerts[k]=1;b.classList.add("on");save()}});
            return;
          }
          alerts[k]=1;b.classList.add("on");save();
          if("Notification" in window&&Notification.permission==="denied")b.title="الإشعارات مقفولة من إعدادات المتصفح — التنبيه هيظهر جوه الصفحة بس";
        });
        r.appendChild(b);
      }
      if(r.dataset.st==="upcoming"&&r.dataset.d&&!r.querySelector(".ks-cd")){
        var ce=r.querySelector(".center");
        if(ce){var c=document.createElement("span");c.className="ks-cd";ce.appendChild(c)}
      }
    });
    tick();
  }
  var t=null;
  function boot(){decorate();
    var host=document.getElementById("leagueBlocks");
    if(host&&window.MutationObserver){new MutationObserver(function(){clearTimeout(t);t=setTimeout(decorate,120)}).observe(host,{childList:true,subtree:true})}
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
  setInterval(function(){if(document.hidden)return;tick()},1000);
  var q=new URLSearchParams(location.search);
  if(q.get("cd")){
    var secs=parseInt(q.get("cd"),10)||90;
    setTimeout(function(){var r=rows()[0];if(!r)return;r.dataset.st="upcoming";r.dataset.d=String(Date.now()+secs*1000);
      if(!r.querySelector(".ks-cd")){var ce=r.querySelector(".center");if(ce){var c=document.createElement("span");c.className="ks-cd";ce.appendChild(c)}}
      tick();},1500);
  }
  if(q.get("goaltest")){
    var side=q.get("goaltest")==="away"?"a":"h";
    setTimeout(function(){var r=rows()[0];if(!r)return;goal(r,side);
      if(alerts[r.dataset.k])notify("تجربة: هدف "+(side==="h"?r.dataset.k.split("|")[0]:r.dataset.k.split("|")[1]));},2500);
  }
})();

/* favourite teams: opt-in banner filter, stored locally (default behaviour unchanged when empty) */
(function(){
  var LS="ks_favs";
  function key(s){return String(s==null?"":s).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,"").replace(/[\u0623\u0625\u0622\u0671]/g,"\u0627").replace(/\u0649/g,"\u064a").replace(/\u0629/g,"\u0647").replace(/[|\u060C,.()\-\u2013\u2014]/g," ").replace(/\s+/g," ").trim().toLowerCase()}
  function signedIn(){try{var s=JSON.parse(sessionStorage.getItem("ks_account_session_v1")||"null");return !!(s&&s.token&&!s.recovery&&s.expires>Date.now()+15000)}catch(e){return false}}
  function guest(){try{var a=JSON.parse(localStorage.getItem(LS)||"[]");return Array.isArray(a)?a:[]}catch(e){return[]}}
  function all(){return signedIn()?(window.KS_ACCOUNT_FAVORITES?window.KS_ACCOUNT_FAVORITES.snapshot().items:[]):guest()}
  async function save(a){if(signedIn()){if(!window.KS_ACCOUNT_FAVORITES)throw Error("FAVORITES_LOADING");await window.KS_ACCOUNT_FAVORITES.save(a);return}localStorage.setItem(LS,JSON.stringify(a))}
  function accountState(){return signedIn()?(window.KS_ACCOUNT_FAVORITES?window.KS_ACCOUNT_FAVORITES.snapshot().state:"loading"):"guest"}
  var saving=false;
  function keys(){var o=[];all().forEach(function(x){var k=x.k||key(x.n);if(o.indexOf(k)<0)o.push(k);(x.a||[]).forEach(function(z){if(z&&o.indexOf(z)<0)o.push(z)})});return o}
  function redraw(){try{if(window.KSREDRAW){window.KSREDRAW();return}}catch(e){}try{location.reload()}catch(e){}}
  var rt=null;function redrawSoon(){clearTimeout(rt);rt=setTimeout(redraw,150)}
  function sync(){var b=document.getElementById("favBtn");if(!b)return;var n=all().length;b.classList.toggle("on",n>0);var t=b.querySelector(".fav-nm");if(t)t.textContent=n?("المفضلة ("+n+")"):"المفضلة"}
  var LSA="ks_allteams4",ALL=null,loading=null,lastQ="";
  function baseKey(s){return key(String(s==null?"":s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[\u00e6]/g,"ae").replace(/[\u00f8]/g,"o").replace(/\u0131/g,"i").replace(/\u0142/g,"l").replace(/\u00df/g,"ss"))}
  var ARX={"Netherlands":"هولندا","1. FC Union Berlin":"يونيون برلين","AEK Athens":"إيه إي كي أثينا","AGF":"آرهوس","AJ Auxerre":"أوكسير","AS Maniema Union":"ماني ما يونيون","AS PSI":"بي إس آي","AS ZAM":"زام","ASKO Kara":"أسكو كارا","ASPAC":"أسباك","ASPL 2000":"إيه إس بي إل 2000","AZ Alkmaar":"ألكمار","Ajax Amsterdam":"أياكس","Al Ahli Wad Medani":"الأهلي ود مدني","Al Anwar":"الأنوار","Al Bukayriyah":"البكيرية","Al Hilal Omdurman":"الهلال أم درمان","Al Hilal Port Sudan":"الهلال بورتسودان","Al Jabalain":"الجبلين","Al Ula":"العلا","Al Zulfi":"الزلفي","Al-Gharafa":"الغرافة","Al-Ghazal FC":"الغزال","Al-Masry":"المصري","Alavés":"ألافيس","Albania":"ألبانيا","Algeria":"الجزائر","Anderlecht":"أندرلخت","Andorra":"أندورا","Angers":"أنجيه","Angola":"أنغولا","Ararat-Armenia":"أرارات أرمينيا","Argentina":"الأرجنتين","Armenia":"أرمينيا","Associação Black Bulls":"بلاك بولز","Atlanta United FC":"أتلانتا يونايتد","Atomic Ngomé":"أتوميك نجومي","Austin FC":"أوستن","Australia":"أستراليا","Austria":"النمسا","Azerbaijan":"أذربيجان","Bahrain":"البحرين","Bazar Brothers":"بازار براذرز","Beijing Guoan":"بكين جوان","Belarus":"بيلاروسيا","Belgium":"بلجيكا","Benin":"بنين","Besiktas":"بشكتاش","Bodo/Glimt":"بودو غليمت","Bolivia":"بوليفيا","Borac Banja Luka":"بوراك بانيا لوكا","Bosnia-Herzegovina":"البوسنة والهرسك","Botswana":"بوتسوانا","Braga":"براغا","Brazil":"البرازيل","Bulgaria":"بلغاريا","Buriram United":"بوريرام يونايتد","Burkina Faso":"بوركينا فاسو","Burundi":"بوروندي","CD Primeiro de Agosto":"بريميرو دي أغوستو","CF Montréal":"مونتريال","CO Korhogo":"كورهوغو","Cameroon":"الكاميرون","Canada":"كندا","Cape Verde":"الرأس الأخضر","Central African Republic":"أفريقيا الوسطى","Chad":"تشاد","Charlotte FC":"شارلوت","Chicago Fire FC":"شيكاغو فاير","Chile":"تشيلي","China":"الصين","Club Africain":"النادي الأفريقي","Club Sportif Sfaxien":"النادي الرياضي الصفاقسي","Colombe Sportiv Du Dja Et Lobo":"كولومب سبورتيف","Colombia":"كولومبيا","Colorado Rapids":"كولورادو رابيدز","Columbus Crew":"كولومبوس كرو","Comoros":"جزر القمر","Congo":"الكونغو","Congo DR":"الكونغو الديمقراطية","Costa Rica":"كوستاريكا","Coventry City":"كوفنتري سيتي","Croatia":"كرواتيا","Curaçao":"كوراساو","Cyprus":"قبرص","Czechia":"التشيك","D.C. United":"دي سي يونايتد","DC Virunga":"في سي فيرونغا","Denmark":"الدنمارك","Deportivo":"ديبورتيفو لا كورونيا","Diambars de Saly":"ديامبارس","Diarra":"ديارا","Dinamo Zagreb":"دينامو زغرب","Djibouti":"جيبوتي","Djibouti Télécom":"جيبوتي تيليكوم","Djoliba":"جوليبا","Douanes":"الجمارك","Durban City":"ديربان سيتي","East End Lions":"إيست إند ليونز","Ecuador":"الإكوادور","Egnatia":"إغناتيا","Egypt":"مصر","El Kanemi Warriors":"الكانمي ووريورز","Elche":"إلتشي","England":"إنجلترا","Entente Boulet Rouge":"إنتنت بوليه روج","Equatorial Guinea":"غينيا الاستوائية","Eritrea":"إريتريا","Espanyol":"إسبانيول","Esperance Sportive de Tunis":"الترجي التونسي","Esperence Sportive de Zarzis":"الترجي الجرجيسي","Estonia":"إستونيا","Eswatini":"إسواتيني","Ethiopia":"إثيوبيا","F.C. København":"كوبنهاغن","FC Cincinnati":"سينسيناتي","FC Cologne":"كولن","FC Dallas":"دالاس","FC Lugano":"لوغانو","FC Midtjylland":"ميتييلاند","FC Nordsjælland":"نورشيلاند","FC Nouadhibou":"نواذيبو","FC Thun":"تون","FC Twente":"تفنتي","Faroe Islands":"جزر فارو","Ferencvaros":"فيرينتسفاروش","Feyenoord Rotterdam":"فينورد","Finland":"فنلندا","France":"فرنسا","Gabon":"الغابون","Gamba Osaka":"غامبا أوساكا","Gambia":"غامبيا","Georgia":"جورجيا","Germany":"ألمانيا","Getafe":"خيتافي","Ghana":"غانا","Gibraltar":"جبل طارق","Greece":"اليونان","Green Mamba":"غرين مامبا","Guinea":"غينيا","Guinea-Bissau":"غينيا بيساو","Hafia":"هافيا","Haiti":"هايتي","Hajduk Split":"هايدوك سبليت","Hapoel Be'er":"هبوعيل بئر السبع","Horoya":"هوروويا","Houston Dynamo FC":"هيوستن دينامو","Hull City":"هال سيتي","Hungary":"المجر","Iberia 1999":"إيبيريا 1999","Iceland":"آيسلندا","Indonesia":"إندونيسيا","Inter D'Escaldes":"إنتر إسكالديس","Inter Miami CF":"إنتر ميامي","Ipswich Town":"إبسويتش تاون","Iran":"إيران","Iraq":"العراق","Israel":"إسرائيل","Italy":"إيطاليا","Ivory Coast":"ساحل العاج","Jablonec":"يابلونيتس","Jagiellonia Bialystok":"ياغيلونيا بياليستوك","Jamaica":"جامايكا","Japan":"اليابان","Jeddah":"جدة","Johor Darul Ta'zim":"جوهور دار التعظيم","Jordan":"الأردن","Jwaneng Galaxy":"جوانينغ غالاكسي","KAA Gent":"خنت","KMKM FC":"كي إم كي إم","Kabuscorp":"كابوسكورب","Kairat Almaty":"كايرات ألماتي","Kaizer Chiefs":"كايزر تشيفز","Kashima Antlers":"كاشيما أنتلرز","Kashiwa Reysol":"كاشيوا ريسول","Kauno Zalgiris":"زالغيريس كاوناس","Kazakhstan":"كازاخستان","Kenya":"كينيا","Kosovo":"كوسوفو","KuPS Kuopio":"كوبس كوبيو","Kuwait":"الكويت","Kyoto Sanga":"كيوتو سانغا","Kyrgyz Republic":"قيرغيزستان","LA Galaxy":"لوس أنجلوس غالاكسي","LAFC":"لوس أنجلوس إف سي","LASK Linz":"لاسك لينتس","Latvia":"لاتفيا","Le Havre AC":"لو هافر","Le Mans":"لومان","Lech Poznan":"ليخ بوزنان","Lesotho":"ليسوتو","Levante":"ليفانتي","Levski Sofia":"ليفسكي صوفيا","Liberia":"ليبيريا","Libya":"ليبيا","Liechtenstein":"ليختنشتاين","Lillestrom":"ليليستروم","Lincoln Red Imps":"لينكولن ريد إمبس","Lithuania":"ليتوانيا","Lorient":"لوريان","Luxembourg":"لوكسمبورغ","MC Alger":"مولودية الجزائر","Madagascar":"مدغشقر","Maghreb As De Fès":"المغرب الفاسي","Malawi":"مالاوي","Mali":"مالي","Malta":"مالطا","Masr":"مصر","Mauritania":"موريتانيا","Mauritius":"موريشيوس","Mexico":"المكسيك","Minnesota United FC":"مينيسوتا يونايتد","Mjällby AIF":"ميالبي","Mogadishu City Club":"مقديشو سيتي","Moldova":"مولدوفا","Montenegro":"الجبل الأسود","Morocco":"المغرب","Mozambique":"موزمبيق","Málaga":"مالقة","NEC Nijmegen":"نيميغن","NK Celje":"تسيليه","Nairobi United":"نيروبي يونايتد","Namibia":"ناميبيا","Nashville SC":"ناشفيل","New England Revolution":"نيو إنجلاند ريفولوشن","New York City FC":"نيويورك سيتي","New Zealand":"نيوزيلندا","Newcastle Jets":"نيوكاسل جتس","Niger":"النيجر","Nigeria":"نيجيريا","North Korea":"كوريا الشمالية","North Macedonia":"مقدونيا الشمالية","Northern Ireland":"أيرلندا الشمالية","Norway":"النرويج","OFI Crete":"أو إف آي كريت","Olympic Safi":"أولمبيك آسفي","Oman":"عُمان","Orlando City SC":"أورلاندو سيتي","Orlando Pirates":"أورلاندو بايرتس","Osasuna":"أوساسونا","Otôho d'Oyo":"أوتوهو","Pafos":"بافوس","Palestine":"فلسطين","Panama":"بنما","Panathinaikos":"باناثينايكوس","Panthere FC":"بانتير","Paraguay":"باراغواي","Paris FC":"باريس إف سي","Peru":"بيرو","Petro de Luanda":"بترو لواندا","Philadelphia Union":"فيلادلفيا يونيون","Pohang Steelers":"بوهانج ستيلرز","Poland":"بولندا","Port FC":"بورت","Portland Timbers":"بورتلاند تيمبرز","Portugal":"البرتغال","Qatar":"قطر","RB Salzburg":"ريد بول سالزبورغ","RSB Berkane":"نهضة بركان","Racing Santander":"راسينغ سانتاندير","Ratchaburi FC":"راتشابوري","Rayo Vallecano":"رايو فاليكانو","Rayon Sport":"رايون سبورت","Real Salt Lake":"ريال سولت ليك","Red Arrows":"ريد أروز","Red Bull New York":"ريد بول نيويورك","Red Star Belgrade":"النجم الأحمر","Republic of Ireland":"أيرلندا","Riga FC":"ريغا","Romania":"رومانيا","Rukinzo":"روكينزو","Rwanda":"رواندا","Réal Bamako":"ريال باماكو","SC Paderborn 07":"بادربورن","SK Brann":"بران","SK Sturm Graz":"شتورم غراتس","San Diego FC":"سان دييغو","San Jose Earthquakes":"سان خوسيه إيرثكويكس","San Marino":"سان مارينو","San Pédro":"سان بيدرو","Sao Tome and Principe":"ساو تومي وبرينسيبي","Saudi Arabia":"السعودية","Scotland":"اسكتلندا","Seattle Sounders FC":"سياتل ساوندرز","Senegal":"السنغال","Serbia":"صربيا","Seychelles":"سيشل","Shanghai Port FC":"شنغهاي بورت","Sierra Leone":"سيراليون","Simba SC":"سيمبا","Singapore":"سنغافورة","Singida Black Stars":"سينغيدا بلاك ستارز","Sint-Truidense":"سينت ترويدن","Slovakia":"سلوفاكيا","Slovan Bratislava":"سلوفان براتيسلافا","Slovenia":"سلوفينيا","Somalia":"الصومال","South Africa":"جنوب أفريقيا","South Korea":"كوريا الجنوبية","South Sudan":"جنوب السودان","Spain":"إسبانيا","Sparta Prague":"سبارتا براغ","Sporting Kansas City":"سبورتينغ كانزاس سيتي","St. Louis CITY SC":"سانت لويس سيتي","Stade Rennais":"رين","Stellenbosch":"ستيلينبوش","Strasbourg":"ستراسبورغ","Sudan":"السودان","Sweden":"السويد","Switzerland":"سويسرا","Syria":"سوريا","Tajikistan":"طاجيكستان","Tanzania":"تنزانيا","Thailand":"تايلاند","The Panthers FC":"ذا بانترز","Togo":"توغو","Toronto FC":"تورونتو","Torreense":"توريينسي","Toulouse":"تولوز","Troyes":"تروا","Tunisia":"تونس","Tusker FC":"تاسكر","Türkiye":"تركيا","UD Internacional":"يو دي إنترناسيونال","UNAM":"بوما يونام","Uganda":"أوغندا","Ukraine":"أوكرانيا","Union St.-Gilloise":"يونيون سان جيلواز","United Arab Emirates":"الإمارات","United States":"الولايات المتحدة","Universitatea Craiova":"يونيفرسيتاتيا كراوفا","Uruguay":"أوروغواي","Uzbekistan":"أوزبكستان","Vancouver Whitecaps":"فانكوفر وايتكابس","Venezia":"فينيزيا","Venezuela":"فنزويلا","Vietnam":"فيتنام","Viktoria Plzen":"فيكتوريا بلزن","Vissel Kobe":"فيسيل كوبي","Vitesse":"فيتيس","Wales":"ويلز","Welwalo Adigrat":"ولوالو أديغرات","Wiliete SC":"ويليتي","Young Africans":"يانغ أفريكانز","ZESCO United":"زيسكو يونايتد","Zambia":"زامبيا","Zimbabwe":"زيمبابوي"};
  window.KS_ARX=ARX;window.KS_AR=!/[?&]ar=0\b/.test(location.search);
  function arOf(en){try{var a=window.KS_LIVE&&window.KS_LIVE.team?window.KS_LIVE.team(en):en;if((!a||a===en)&&ARX[en])return ARX[en];return a||en}catch(e){return en}}
  function favIdentity(en,logo,comp,id){
    var raw=String(en||"").trim(), src=String(logo||""), tid=String(id||"");
    if(!comp){
      if(/^(?:al[ -]?ahly(?: (?:fc|sc|cairo))?|الأهلي المصري|الأهلي|الاهلي)$/i.test(raw)||/alahly|al-ahly|\/teams\/1064\.png/i.test(src))comp="egy";
      else if(/(?:\/2276\.png|\/teams\/2939\.png)/.test(src)||/ittihad jeddah/i.test(raw)) {comp="ksa.1";tid="2276"}
      else if(/ittihad alexandria|الاتحاد السكندري/i.test(raw)||/filgoal\.com\/Photos\/Team\/Medium\/13\.png|\/teams\/1572\.png/.test(src))comp="egy";
    }
    if(comp&&/^(egy|egycup|egycap|egylc|egysuper)$/.test(comp)&&/^(?:al[ -]?ittihad(?: fc)?|al ittihad alexandria|ittihad alexandria|الاتحاد|الاتحاد السكندري)$/i.test(raw))raw="الاتحاد السكندري";
    return {raw:raw,comp:comp||"",id:tid};
  }
  function favLogo(en,logo,comp,id){
    var live=window.KS_LIVE, x=favIdentity(en,logo,comp,id);
    if(!live||!live.teamLogoIn)return logo||"";
    var resolved=live.teamLogoIn(x.comp,x.raw,logo,x.id);
    return resolved&&resolved!==live.UNKNOWN_LOGO?resolved:logo||"";
  }
  function mk(en,logo,extra,comp,id){var ident=favIdentity(en,logo,comp,id), ar=ident.comp&&window.KS_LIVE&&window.KS_LIVE.teamIn?window.KS_LIVE.teamIn(ident.comp,ident.raw):arOf(en);if(ar===en&&ARX[en])ar=ARX[en];var hasAr=ar&&ar!==en,disp=hasAr?ar:en,k=baseKey(disp),al=[baseKey(en)];if(hasAr)al.push(baseKey(ar));(extra||[]).forEach(function(x){var kx=baseKey(x);if(kx&&al.indexOf(kx)<0)al.push(kx)});return{k:k,n:disp,e:en,l:favLogo(ident.raw,logo,ident.comp,ident.id),c:ident.comp,id:ident.id,a:al,h:al.join(" | ")}}
  function rowsTeams(){var out={},rows=document.querySelectorAll("#leagueBlocks .match-row");for(var i=0;i<rows.length;i++){var r=rows[i],k=r.dataset&&r.dataset.k;if(!k)continue;var p=k.split("|"),imgs=r.querySelectorAll("img"),logos=[];for(var j=0;j<imgs.length;j++)logos.push(imgs[j].getAttribute("src")||"");[p[0],p[1]].forEach(function(nm,idx){if(!nm)return;var side=idx?"away":"home";var t=mk(r.dataset[side+"Raw"]||nm,logos[idx]||"",[nm],r.dataset.comp,r.dataset[side+"Id"]);if(!out[t.k])out[t.k]=t})}return out}
  function loadCache(){try{var c=JSON.parse(localStorage.getItem(LSA)||"null");if(c&&c.list&&Date.now()-c.t<3*864e5)return c.list}catch(e){}return null}
  function fetchJSON(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.json()})}
  function loadAll(){
    if(ALL)return Promise.resolve(ALL);
    var c=loadCache();if(c){ALL=c;return Promise.resolve(ALL)}
    if(loading)return loading;
    var map={};function add(en,logo,extra,comp,id){if(!en||/^(TBD|Nations$)/.test(en))return;var t=mk(en,logo,extra,comp,id);if(!map[t.k]||!map[t.k].l&&t.l)map[t.k]=t}
    var comps=(window.KS_LIVE&&window.KS_LIVE.COMPS||[]).filter(function(c){return!c.src});
    var chain=Promise.resolve();
    comps.forEach(function(cp){chain=chain.then(function(){return fetchJSON("https://site.api.espn.com/apis/v2/sports/soccer/"+cp.id+"/standings").then(function(j){(function w(o){if(!o)return;if(o.standings&&o.standings.entries)o.standings.entries.forEach(function(e){var t=e.team;if(t)add(t.displayName||t.name,t.logos&&t.logos[0]&&t.logos[0].href,[t.shortDisplayName,t.name,t.location],cp.id,t.id)});(o.children||[]).forEach(w)})(j)}).catch(function(){})})});
    ["caf.confed","ksa.kings.cup"].forEach(function(id){chain=chain.then(function(){return fetchJSON("https://site.api.espn.com/apis/site/v2/sports/soccer/"+id+"/teams?limit=200").then(function(j){((((j.sports||[{}])[0].leagues||[{}])[0]).teams||[]).forEach(function(x){var t=x.team;if(t)add(t.displayName||t.name,t.logos&&t.logos[0]&&t.logos[0].href,[t.shortDisplayName,t.name,t.location],id,t.id)})}).catch(function(){})})});
    chain=chain.then(function(){return fetchJSON("fixtures.json").then(function(j){(j.matches||[]).forEach(function(m){var comp=m.comp||((m.country==="Egypt"||String(m.leagueId)==="233")?"egy":"");add(m.home,m.homeLogo,[],comp,m.homeId);add(m.away,m.awayLogo,[],comp,m.awayId)})}).catch(function(){})});
    loading=chain.then(function(){var l=Object.keys(map).map(function(k){return map[k]});if(l.length>40){ALL=l;try{localStorage.setItem(LSA,JSON.stringify({t:Date.now(),list:l}))}catch(e){}}loading=null;return l});
    return loading}
  function match(t,qk){var h=snorm(t.h||key(t.n)),h2=h.replace(/(^| )\u0627\u0644/g,"$1");var toks=qk.split(" ");for(var i=0;i<toks.length;i++){var x=toks[i];if(!x)continue;var x2=x.replace(/^\u0627\u0644/,"");if(h.indexOf(x)<0&&h2.indexOf(x2)<0)return false}return true}
  function teams(){var m={};var base=ALL||loadCache()||[];base.forEach(function(t){m[t.k]=t});var r=rowsTeams();Object.keys(r).forEach(function(k){if(!m[k])m[k]=r[k];else if(r[k].l&&r[k].l!==window.KS_LIVE.UNKNOWN_LOGO)m[k]=Object.assign({},m[k],{l:r[k].l,c:r[k].c,id:r[k].id})});all().forEach(function(x){var k=x.k||key(x.n);if(!m[k])m[k]={k:k,n:x.n,e:x.e||"",l:x.l||"",c:x.c||"",id:x.id||"",a:x.a||[k],h:(x.a||[k]).join(" | ")}});return Object.keys(m).map(function(k){var _t=Object.assign({},m[k]);_t.l=favLogo(_t.e||_t.n,_t.l,_t.c,_t.id);_t.nat=/\/teamlogos\/countries\//.test(String(_t.l||""));return _t}).sort(function(a,b){var sa=cur0().indexOf(a.k)>=0?0:1,sb=cur0().indexOf(b.k)>=0?0:1;return sa-sb||sortKey(a.n).localeCompare(sortKey(b.n),"ar")||String(a.n).localeCompare(String(b.n),"ar")})}
  function snorm(v){return String(v==null?"":v).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,"").replace(/[\u0623\u0625\u0622\u0671]/g,"\u0627").replace(/\u0649/g,"\u064A").replace(/\u0626/g,"\u064A").replace(/\u0629/g,"\u0647").replace(/\u0624/g,"\u0648").replace(/[\u0621]/g,"")}
  function sortKey(v){var t=snorm(v).replace(/[^\u0621-\u064A0-9\u0660-\u0669A-Za-z ]/g," ").replace(/\s+/g," ").trim();if(t.length>4&&t.slice(0,2)==="\u0627\u0644")t=t.slice(2);return t}
  function cur0(){return all().map(function(x){return x.k||key(x.n)})}
  function sheet(){var ov=document.getElementById("favSheet");if(ov)return ov;ov=document.createElement("div");ov.id="favSheet";ov.className="fav-ov";ov.hidden=true;ov.addEventListener("click",function(e){if(e.target===ov)close()});document.body.appendChild(ov);return ov}
  function close(){lastQ="";var o=document.getElementById("favSheet");if(o)o.hidden=true;document.body.classList.remove("fav-open")}
  function render(){
    var ov=sheet(),list=teams(),q=lastQ,cur=cur0();
    ov.innerHTML="";
    var p=document.createElement("div");p.className="fav-panel";p.setAttribute("role","dialog");p.setAttribute("aria-label","الفرق المفضلة");
    var hd=document.createElement("div");hd.className="fav-head";
    var h=document.createElement("h3");h.textContent="الفرق المفضلة";hd.appendChild(h);
    var x=document.createElement("button");x.type="button";x.className="fav-x";x.textContent="\u2715";x.setAttribute("aria-label","قفل");x.addEventListener("click",close);hd.appendChild(x);
    p.appendChild(hd);
    var note=document.createElement("div");note.className="fav-note";note.textContent="اختار فريق أو أكثر، والبانر هيعرض ماتشه. لو مفيش اختيار، هيفضل يعرض ماتش اليوم زي العادي.";p.appendChild(note);
    if(signedIn()){
      var ast=accountState(),syncNote=document.createElement("div");syncNote.className="fav-note";syncNote.setAttribute("role","status");syncNote.textContent=ast==="ready"?"المفضلة مرتبطة بحسابك":ast==="error"?"تعذر تحميل مفضلة الحساب. أعد المحاولة.":"بنحمّل مفضلة الحساب…";p.appendChild(syncNote);
      if(ast==="error"){var retry=document.createElement("button");retry.type="button";retry.className="fav-row";retry.textContent="إعادة المحاولة";retry.onclick=function(){if(window.KS_ACCOUNT_FAVORITES)window.KS_ACCOUNT_FAVORITES.load(true).catch(function(){})};p.appendChild(retry)}
      if(ast==="ready"&&guest().length){var imp=document.createElement("button");imp.type="button";imp.className="fav-row";imp.textContent="إضافة مفضلة الجهاز إلى حسابي";imp.onclick=async function(){if(saving)return;saving=true;imp.disabled=true;try{var merged=all(),keys=new Set(merged.map(function(x){return x.k}));guest().forEach(function(x){if(x.k&&!keys.has(x.k)){merged.push(x);keys.add(x.k)}});await save(merged);sync();render();redrawSoon()}catch(e){syncNote.textContent="تعذر الحفظ؛ لم تتغير مفضلة الجهاز."}finally{saving=false;imp.disabled=false}};p.appendChild(imp)}
    }
    var inp=document.createElement("input");inp.className="fav-in";inp.type="search";inp.placeholder="دوّر على فريق…";inp.setAttribute("aria-label","بحث عن فريق");p.appendChild(inp);
    var box=document.createElement("div");box.className="fav-list";
    function paint(){
      box.innerHTML="";
      var qk=snorm(baseKey(q)),shown=0;
      function addRow(t){
        shown++;
        var on=cur.indexOf(t.k)>=0;
        var row=document.createElement("button");row.type="button";row.className="fav-row"+(on?" on":"");
        if(t.l){var im=document.createElement("img");im.alt="";im.loading=on?"eager":"lazy";im.decoding="async";if(on)im.fetchPriority="high";im.src=t.l;row.appendChild(im)}else{var ph=document.createElement("span");ph.className="fav-ph";row.appendChild(ph)}var nm=document.createElement("span");nm.className="fav-nm";nm.textContent=t.n;row.appendChild(nm);if(t.e&&baseKey(t.e)!==baseKey(t.n)){var sb=document.createElement("small");sb.className="fav-en";sb.textContent=t.e;nm.appendChild(sb)}
        var st=document.createElement("span");st.className="fav-star";st.textContent=on?"\u2605":"\u2606";row.appendChild(st);
        row.addEventListener("click",async function(){
          if(saving||signedIn()&&accountState()!=="ready")return;
          var i=cur.indexOf(t.k);
          var a=all(),idx=-1;a.forEach(function(y,j){if((y.k||key(y.n))===t.k)idx=j});
          if(i>=0){if(idx>=0)a.splice(idx,1)}else if(idx<0)a.push({k:t.k,n:t.n,e:t.e,c:t.c,id:t.id,l:t.l||"",a:t.a||[t.k]});
          saving=true;row.disabled=true;try{await save(a)}catch(e){note.textContent="تعذر حفظ الاختيار. أعد المحاولة.";return}finally{saving=false;row.disabled=false}
          cur=cur0();sync();
          if(q){q="";lastQ="";inp.value=""}
          if(i<0){var tt=p.querySelector(".fav-toast");if(!tt){tt=document.createElement("div");tt.className="fav-toast";tt.setAttribute("role","status");p.appendChild(tt)}tt.textContent="تم الاختيار";tt.classList.remove("on");void tt.offsetWidth;tt.classList.add("on");clearTimeout(tt._t);tt._t=setTimeout(function(){tt.classList.remove("on")},1400)}
          paint();redrawSoon();
        });
        box.appendChild(row)
      }
      var _g={nat:[],club:[]};
      list.forEach(function(t){if(qk&&!match(t,qk))return;(_g[t.nat?"nat":"club"]).push(t)});
      function secHead(txt,padTop){var sh=document.createElement("div");sh.className="fav-sec";sh.textContent=txt;sh.style.cssText="font-size:12.5px;font-weight:800;opacity:.6;padding:"+padTop+" 8px 6px;letter-spacing:.2px";box.appendChild(sh)}
      if(_g.nat.length){secHead("منتخبات","4px");_g.nat.forEach(addRow)}
      if(_g.club.length){if(_g.nat.length)secHead("أندية","16px");_g.club.forEach(addRow)}
      if(!shown){var e=document.createElement("div");e.className="fav-empty";e.textContent="مفيش فرق مطابقة";box.appendChild(e)}
      if(cur.length){var cl=document.createElement("button");cl.type="button";cl.className="fav-row";cl.style.justifyContent="center";cl.textContent="مسح كل المفضلة";cl.addEventListener("click",async function(){if(saving||signedIn()&&accountState()!=="ready")return;saving=true;cl.disabled=true;try{await save([]);cur=cur0();sync();paint();redrawSoon()}catch(e){note.textContent="تعذر الحفظ. أعد المحاولة."}finally{saving=false;cl.disabled=false}});box.appendChild(cl)}
    }
    paint();
    inp.value=q;inp.addEventListener("input",function(){q=inp.value;lastQ=q;paint()});
    p.appendChild(box);ov.appendChild(p)
  }
  function open(){if(signedIn()&&window.KS_ACCOUNT_FAVORITES)window.KS_ACCOUNT_FAVORITES.load(true).catch(function(){});render();var ov=sheet();ov.hidden=false;var before=ALL;if(!ALL&&!loadCache()){var nt=ov.querySelector(".fav-note");if(nt)nt.textContent="بنحمّل كل الفرق…";}loadAll().then(function(){var o2=document.getElementById("favSheet");if(o2&&!o2.hidden&&ALL!==before){var sc=o2.querySelector(".fav-list"),st=sc?sc.scrollTop:0,fv=o2.querySelector(".fav-in"),v=fv?fv.value:"";render();var l2=o2.querySelector(".fav-list");if(l2)l2.scrollTop=st}});document.body.classList.add("fav-open");var i=ov.querySelector(".fav-in");if(i&&window.matchMedia("(min-width:520px)").matches)try{i.focus()}catch(e){}}
  function mount(){
    var fr=document.querySelector(".filter-row");if(!fr)return;
    if(document.getElementById("favBtn")){sync();return}
    var b=document.createElement("button");b.id="favBtn";b.type="button";b.className="fav-btn";
    var s=document.createElement("span");s.className="fav-star";s.textContent="\u2605";b.appendChild(s);
    var n=document.createElement("span");n.className="fav-nm";n.textContent="المفضلة";b.appendChild(n);
    b.addEventListener("click",open);fr.appendChild(b);sync()
  }
  function boot(){mount();var host=document.getElementById("leagueBlocks");if(host&&window.MutationObserver){var t=null;new MutationObserver(function(){clearTimeout(t);t=setTimeout(mount,200)}).observe(host,{childList:true,subtree:true})}}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
  document.addEventListener("keydown",function(e){if("Escape"===e.key)close()});
  window.addEventListener("ks-account-favorites",function(){sync();var ov=document.getElementById("favSheet");if(ov&&!ov.hidden&&!saving)render();redrawSoon()});
  window.KSFAV={key:key,keys:keys,all:all,loadAll:loadAll,teams:teams};
})();

/* banner layout: default C with effects and Arabic names; ?bv=0 old layout, ?bv=a|b alternates, ?fx=0 no effects, ?ar=0 English names */
(function(){
  var mm=/[?&]bv=([abc0])\b/.exec(location.search);var V=mm?mm[1]:"c";if(V==="0")return;
  window.KS_AR=!/[?&]ar=0\b/.test(location.search);
  document.documentElement.classList.add("bv-"+V);
  function cell(logo,name){var d=document.createElement("div");d.className="mb8-vcell";if(logo){var l=logo.cloneNode(true);l.className="mb8-logo";d.appendChild(l)}var n=document.createElement("span");n.className="mb8-nm";n.textContent=name;d.appendChild(n);return d}
  var FX=!/[?&]fx=0\b/.test(location.search);if(FX)document.documentElement.classList.add("bv-fx");
  var BT=(/[?&]bvt=(\w+)/.exec(location.search)||[])[1];
  window.KSBV=function(m8,c8,x1,x2,a,live,known){
    var row=c8.querySelector(".mb8-score"),scoreNode=row.querySelector(".mb8-n"),sc=scoreNode.firstChild.nodeValue;
    var hn=row.children[0].querySelector(".mb8-nm").textContent,an=row.children[2].querySelector(".mb8-nm").textContent;
    if(BT==="long"||BT==="live"){hn="مانشستر يونايتد";an="برايتون آند هوف ألبيون"}
    if(BT==="live"){sc="٢ : ١";var pl=c8.querySelector(".mb8-pill");if(pl){pl.className="mb8-pill is-live";pl.innerHTML='<i class="mb8-dot"></i>مباشر دلوقتي'}var mb=document.createElement("span");mb.className="mb8-min";mb.textContent="٦٧'";m8.appendChild(mb)}
    if(BT==="en"){hn="Manchester United";an="Brighton & Hove Albion"}
    var cr=m8.querySelector(".mb8-crests");
    if(V==="b"){
      row.style.display="none";var _o=m8.querySelector(".mb8-crests");if(_o)_o.style.display="none";
      var g=document.createElement("div");g.className="mb8-vb";
      var mid=document.createElement("b");mid.className="mb8-n";mid.textContent=sc;
      var mqb=m8.querySelector(".mb8-min");if(mqb)mid.appendChild(mqb);g.appendChild(cell(x1,hn));g.appendChild(mid);g.appendChild(cell(x2,an));c8.appendChild(g)
    }
    if(V==="c"){
      row.style.display="none";var _o=m8.querySelector(".mb8-crests");if(_o)_o.style.display="none";
      var h=document.createElement("div");h.className="mb8-vc";
      function mk(t,c,txt,col){var e=document.createElement(t);e.className=c;if(txt!=null)e.textContent=txt;e.style.gridColumn=col;e.style.gridRow="1";return e}
      function crest(x,col){
        var w=mk("div","mb8-vcr",null,col);
        if(!x)return w;
        // Move the real image so its existing load/error fallback listeners remain intact.
        x.className="mb8-logo";w.appendChild(x);
        function normalize(){
          try{
            if(!x.naturalWidth||!x.naturalHeight)return;
            var scale=Math.min(1,160/Math.max(x.naturalWidth,x.naturalHeight));
            var sw=Math.max(1,Math.round(x.naturalWidth*scale)),sh=Math.max(1,Math.round(x.naturalHeight*scale));
            var sample=document.createElement("canvas");sample.width=sw;sample.height=sh;
            var ctx=sample.getContext("2d",{willReadFrequently:true});ctx.drawImage(x,0,0,sw,sh);
            var data=ctx.getImageData(0,0,sw,sh).data,l=sw,r=-1,t=sh,b=-1;
            for(var y=0;y<sh;y++)for(var z=0;z<sw;z++)if(data[(y*sw+z)*4+3]>24){l=Math.min(l,z);r=Math.max(r,z);t=Math.min(t,y);b=Math.max(b,y)}
            if(r<l||b<t)return;
            // Keep the original proportions; remove transparent margins only.
            var sx=Math.max(0,l/scale),sy=Math.max(0,t/scale),cw=Math.min(x.naturalWidth-sx,(r-l+1)/scale),ch=Math.min(x.naturalHeight-sy,(b-t+1)/scale);
            var out=w.querySelector(".mb8-normalized");
            if(!out){out=document.createElement("canvas");out.className="mb8-normalized";out.setAttribute("aria-hidden","true");w.appendChild(out)}
            out.width=out.height=192;
            var f=184/Math.max(cw,ch),dw=cw*f,dh=ch*f;
            out.getContext("2d").drawImage(x,sx,sy,cw,ch,(192-dw)/2,(192-dh)/2,dw,dh);
            x.classList.add("mb8-trimmed");
          }catch(e){var out=w.querySelector(".mb8-normalized");if(out)out.remove();x.classList.remove("mb8-trimmed")}
        }
        x.addEventListener("load",normalize);
        x.addEventListener("error",function(){var out=w.querySelector(".mb8-normalized");if(out)out.remove();x.classList.remove("mb8-trimmed")});
        if(x.complete)normalize();
        return w;
      }
      var gL=mk("div","mb8-vg",null,"1"),gR=mk("div","mb8-vg",null,"3");
      gL.appendChild(crest(x1,"auto"));gL.appendChild(mk("span","mb8-nm",hn,"auto"));
      gR.appendChild(mk("span","mb8-nm",an,"auto"));gR.appendChild(crest(x2,"auto"));
      var sb=mk("b","mb8-n",sc,"2");var mq=m8.querySelector(".mb8-min");if(mq)sb.appendChild(mq);
      h.appendChild(gL);h.appendChild(sb);h.appendChild(gR);
      c8.appendChild(h);
    }
  };
})();

/* قايمة البطولات: كل بطولة تفتح ورقة الترتيب والهدافين في أي يوم، حتى لو مفيش ماتشات */
(function(){
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
  function sheet(){
    var ov=document.getElementById("compSheet");
    if(ov)return ov;
    ov=el("div","fav-ov");ov.id="compSheet";ov.hidden=true;
    ov.addEventListener("click",function(e){if(e.target===ov)close()});
    var p=el("div","fav-panel");p.setAttribute("role","dialog");p.setAttribute("aria-modal","true");p.setAttribute("aria-label","جداول البطولات");
    var h=el("div","fav-head");
    h.appendChild(el("h3",null,"جداول البطولات"));
    var x=el("button","dash-x","✕");x.type="button";x.setAttribute("aria-label","قفل");x.addEventListener("click",close);h.appendChild(x);
    p.appendChild(h);
    p.appendChild(el("p","fav-note","اختار بطولة تشوف ترتيبها وهدافينها في أي وقت."));var si=el("input","fav-in");si.type="search";si.id="compQ";si.placeholder="دوّر على بطولة";si.setAttribute("aria-label","دوّر على بطولة");si.autocomplete="off";si.enterKeyHint="search";p.appendChild(si);
    var list=el("div","fav-list");list.id="compList";(function(){function nz(s){return String(s||"").replace(/[\u064B-\u065F\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").toLowerCase().trim()}si.addEventListener("input",function(){var q=nz(si.value),n=0;list.querySelectorAll(".fav-row").forEach(function(r){var m=!q||nz(r.dataset.q).indexOf(q)>=0;r.hidden=!m;if(m)n++});var em=list.querySelector(".fav-empty");if(!n){if(!em){em=el("div","fav-empty","مفيش بطولة بالاسم ده.");list.appendChild(em)}}else if(em)em.remove();ov.classList.toggle("q",!!q);list.scrollTop=0})})();
    p.appendChild(list);
    ov.appendChild(p);document.body.appendChild(ov);
    return ov;
  }
  function build(){
    var ov=sheet(),list=ov.querySelector("#compList");
    if(!list||list.getAttribute("data-done"))return;
    var comps=(window.KS_LIVE&&window.KS_LIVE.COMPS)||[];
    comps.forEach(function(c){
      var b=el("button","fav-row");b.type="button";
      var lg=null;try{lg=window.KS_LIVE.compLogo?window.KS_LIVE.compLogo(c.id):null}catch(e){}
      if(lg){var im=el("img");im.src=lg;im.alt="";im.loading="lazy";b.appendChild(im)}
      var sp=el("span");
      sp.appendChild(el("b",null,c.name));
      var hasTable=!("src" in c)||"egy"===c.id||"caf.confed"===c.id;
      b.dataset.q=c.name;
      b.appendChild(sp);
      b.addEventListener("click",function(){close();setTimeout(function(){try{window.KSDASH&&window.KSDASH(c.id)}catch(e){}},80)});
      list.appendChild(b);
    });
    list.setAttribute("data-done","1");
  }
  function open(){var ov=sheet();build();var qi=ov.querySelector("#compQ");if(qi&&qi.value){qi.value="";qi.dispatchEvent(new Event("input"))}ov.hidden=false;document.body.classList.add("fav-open");var l=ov.querySelector(".fav-list");if(l)l.scrollTop=0}
  function close(){var ov=document.getElementById("compSheet");if(ov)ov.hidden=true;document.body.classList.remove("fav-open")}
  function mount(){
    var fr=document.querySelector(".filter-row");if(!fr)return;
    if(document.getElementById("compBtn"))return;
    var b=el("button","fav-btn");b.id="compBtn";b.type="button";b.setAttribute("aria-label","جداول البطولات");
    b.appendChild(el("span","fav-star","☰"));
    b.appendChild(el("span","fav-nm","الجداول"));
    b.addEventListener("click",open);
    fr.appendChild(b);
  }
  function boot(){mount();var host=document.getElementById("leagueBlocks");if(host&&window.MutationObserver){var t=null;new MutationObserver(function(){clearTimeout(t);t=setTimeout(mount,200)}).observe(host,{childList:true,subtree:true})}}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
  document.addEventListener("keydown",function(e){if("Escape"===e.key)close()});
  (function(){var vv=window.visualViewport;function set(){var s=document.documentElement.style;s.setProperty("--vvh",vv.height+"px");s.setProperty("--vvt",vv.offsetTop+"px")}if(vv){vv.addEventListener("resize",set);vv.addEventListener("scroll",set);set()}})();window.KSCOMPS={open:open,close:close};
})();

/* Theme contrast: inspect each local competition asset once, never team crests. */
(function(){
  var root=new URL("./",document.baseURI),dir=new URL("lg/",root).href,known=new Set(),cache=new Map(),seen=new WeakMap();
  var live=window.KS_LIVE;
  if(live&&live.compLogo)(live.COMPS||[]).forEach(function(cp){try{var path=live.compLogo(cp.id);if(path)known.add(new URL(path,root).href)}catch(_){}});
  function classification(im){
    var cv=document.createElement("canvas");cv.width=64;cv.height=64;
    var ctx=cv.getContext("2d",{willReadFrequently:true});if(!ctx)return "";
    ctx.drawImage(im,0,0,64,64);
    var p=ctx.getImageData(0,0,64,64).data,solid=0,white=0,transparent=0;
    for(var i=0;i<p.length;i+=4){if(p[i+3]<32){transparent++;continue}if(p[i+3]<180)continue;solid++;var lo=Math.min(p[i],p[i+1],p[i+2]),hi=Math.max(p[i],p[i+1],p[i+2]);if(lo>=220&&hi-lo<=22)white++}
    return transparent>=64&&solid>=12&&white/solid>=.96?"mono":"";
  }
  function inspect(im){
    if(!im||im.tagName!=="IMG")return;
    var src=im.currentSrc||im.src;if(!src)return;
    if(seen.get(im)===src)return;
    if(!src.startsWith(dir)&&!known.has(src)){im.removeAttribute("data-ks-league-contrast");seen.delete(im);return}
    if(!im.complete||!im.naturalWidth)return;
    seen.set(im,src);
    var result=cache.get(src);
    if(result===undefined){try{result=new URL(src).origin===root.origin?classification(im):""}catch(_){result=""}cache.set(src,result)}
    if(result)im.setAttribute("data-ks-league-contrast",result);else im.removeAttribute("data-ks-league-contrast");
  }
  function scan(node){if(node.nodeType!==1)return;inspect(node);if(node.querySelectorAll)node.querySelectorAll("img").forEach(inspect)}
  document.addEventListener("load",function(e){inspect(e.target)},true);
  new MutationObserver(function(changes){changes.forEach(function(change){if(change.type==="attributes"){var im=change.target;im.removeAttribute("data-ks-league-contrast");seen.delete(im);inspect(im)}else change.addedNodes.forEach(scan)})}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["src","srcset"]});
  scan(document.documentElement);
})();

/* Team pages: the app links only to pages present in the published team index. */
function KSTeamState(){return window.KSTeamPageState||(window.KSTeamPageState={keys:null,p:null})}
function KSTeamLoad(){var s=KSTeamState();if(s.p)return s.p;s.p=fetch("team-index.json",{cache:"no-cache"}).then(function(r){return r.ok?r.json():null}).then(function(j){s.keys=new Set(j&&Array.isArray(j.keys)?j.keys:[]);s.teams=j&&j.teams&&typeof j.teams==="object"?j.teams:{};return s.keys}).catch(function(){s.keys=new Set();return s.keys});return s.p}
function KSTeamHref(comp,id){if(!comp||id==null||String(id)==="")return null;var s=KSTeamState();if(!s.keys){KSTeamLoad();return null}var k=comp+"-"+String(id);return s.keys.has(k)?"/team/"+encodeURIComponent(k)+"/":null}
function KSTeamList(comp){var s=KSTeamState();if(!s.keys||!s.teams)return null;var a=s.teams[comp];return Array.isArray(a)?a:[]}
try{KSTeamLoad()}catch(_tp){}

/* Sidebar leagues section: collapsed until hovered or focused, pinned by a click.
 * The CSS does the opening; this only keeps aria-expanded honest. */
(function(){
  var g=document.querySelector(".rail-group"),b=g&&g.querySelector(".rail-title");
  if(!b)return;
  function sync(){var open=g.classList.contains("open")||g.matches(":hover")||g.contains(document.activeElement);b.setAttribute("aria-expanded",open?"true":"false")}
  ["mouseenter","mouseleave","focusin","focusout"].forEach(function(ev){g.addEventListener(ev,function(){setTimeout(sync,0)})});
  b.addEventListener("click",function(){g.classList.toggle("open");sync()});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&g.classList.contains("open")){g.classList.remove("open");b.focus();sync()}});
  sync();
})();

/* Arabic display names: the same map the generated pages use (scripts/national-names-ar.json).
 * Applied to rendered text only - match identity, favourites and team-page keys keep the
 * source name, so nothing that compares names ever sees a translated string. */
var KS_AR_NAMES={"Albania":"ألبانيا","Andorra":"أندورا","Argentina":"الأرجنتين","Armenia":"أرمينيا","Australia":"أستراليا","Austria":"النمسا","Azerbaijan":"أذربيجان","Bahrain":"البحرين","Belarus":"بيلاروسيا","Belgium":"بلجيكا","Bolivia":"بوليفيا","Bosnia-Herzegovina":"البوسنة والهرسك","Brazil":"البرازيل","Bulgaria":"بلغاريا","Chile":"تشيلي","China":"الصين","Chinese Taipei":"تايبيه الصينية","Colombia":"كولومبيا","Cook Islands":"جزر كوك","Costa Rica":"كوستاريكا","Coventry City":"كوفنتري سيتي","Croatia":"كرواتيا","Cyprus":"قبرص","Czechia":"التشيك","Denmark":"الدنمارك","Dominican Republic":"الدومينيكان","Ecuador":"الإكوادور","England":"إنجلترا","Estonia":"إستونيا","Eswatini":"إسواتيني","Faroe Islands":"جزر فارو","Finland":"فنلندا","France":"فرنسا","Georgia":"جورجيا","Germany":"ألمانيا","Gibraltar":"جبل طارق","Greece":"اليونان","Honduras":"هندوراس","Hull City":"هال سيتي","Hungary":"المجر","Iceland":"آيسلندا","India":"الهند","Indonesia":"إندونيسيا","Ipswich Town":"إبسويتش تاون","Iran":"إيران","Iraq":"العراق","Israel":"إسرائيل","Italy":"إيطاليا","Jamaica":"جامايكا","Japan":"اليابان","Jordan":"الأردن","Kazakhstan":"كازاخستان","Kosovo":"كوسوفو","Kuwait":"الكويت","Kyrgyz Republic":"قيرغيزستان","Latvia":"لاتفيا","Lebanon":"لبنان","Liechtenstein":"ليختنشتاين","Lithuania":"ليتوانيا","Luxembourg":"لوكسمبورج","Malaysia":"ماليزيا","Malta":"مالطا","Moldova":"مولدوفا","Montenegro":"الجبل الأسود","Netherlands":"هولندا","New Zealand":"نيوزيلندا","North Macedonia":"مقدونيا الشمالية","Northern Ireland":"أيرلندا الشمالية","Norway":"النرويج","Palestine":"فلسطين","Panama":"بنما","Paraguay":"باراجواي","Peru":"بيرو","Poland":"بولندا","Portugal":"البرتغال","Qatar":"قطر","Republic of Ireland":"أيرلندا","Romania":"رومانيا","Russia":"روسيا","San Marino":"سان مارينو","Saudi Arabia":"السعودية","Scotland":"اسكتلندا","Serbia":"صربيا","Singapore":"سنغافورة","Slovakia":"سلوفاكيا","Slovenia":"سلوفينيا","South Korea":"كوريا الجنوبية","Spain":"إسبانيا","Suriname":"سورينام","Sweden":"السويد","Switzerland":"سويسرا","Syria":"سوريا","Tahiti":"تاهيتي","Turkey":"تركيا","Türkiye":"تركيا","Ukraine":"أوكرانيا","United Arab Emirates":"الإمارات","United States":"الولايات المتحدة","Uruguay":"أوروجواي","Uzbekistan":"أوزبكستان","Venezuela":"فنزويلا","Vietnam":"فيتنام","Wales":"ويلز","Yemen":"اليمن","AEK Athens":"أيك أثينا","AFC Wimbledon":"إيه إف سي ويمبلدون","AGF":"آرهوس","AJ Auxerre":"أوكسير","AZ Alkmaar":"ألكمار","Accrington Stanley":"أكرينجتون ستانلي","Ajax Amsterdam":"أياكس أمستردام","Al Hilal Omdurman":"الهلال السوداني","Al-Gharafa":"الغرافة","Alanyaspor":"ألانيا سبور","Alavés":"ألافيس","Albacete":"ألباسيتي","Alcoyano":"ألكويانو","Aldershot Town":"ألدرشوت تاون","Almería":"ألميريا","Altrincham":"ألترينشام","Anderlecht":"أندرلخت","Angers":"أنجيه","Ararat-Armenia":"أرارات أرمينيا","Atlanta United FC":"أتلانتا يونايتد","Atlético Baleares":"أتلتيكو بالياريس","Atlético Paso":"أتلتيكو باسو","Austin FC":"أوستن","Badajoz":"باداخوز","Barakaldo":"باراكالدو","Barnet":"بارنيت","Barnsley":"بارنسلي","Barrow":"بارو","Beijing Guoan":"بكين غوان","Berkhamsted":"بيركهامستيد","Besiktas":"بشكتاش","Blackpool":"بلاكبول","Bodo/Glimt":"بودو غليمت","Borac Banja Luka":"بوراتس بانيا لوكا","Boreham Wood":"بورهام وود","Bradford City":"برادفورد سيتي","Braga":"براغا","Bristol Rovers":"بريستول روفرز","Bromley":"بروملي","Burgos":"بورغوس","Buriram United":"بوريهام يونايتد","Burton Albion":"بيرتون ألبيون","Cambridge United":"كامبريدج يونايتد","Carlisle United":"كارلايل يونايتد","Castellón":"كاستيون","Caykur Rizespor":"ريزه سبور","Ceuta":"سبتة","Charlotte FC":"شارلوت","Cheltenham Town":"تشيلتنهام تاون","Chesterfield":"تشيسترفيلد","Chicago Fire FC":"شيكاغو فاير","Club Africain":"النادي الإفريقي","Club Sportif Sfaxien":"الصفاقسي","Colchester United":"كولتشستر يونايتد","Colorado Rapids":"كولورادو رابيدز","Columbus Crew":"كولومبوس كرو","Crawley Town":"كرولي تاون","Crewe Alexandra":"كرو ألكساندرا","Cultural Leonesa":"كولتورال ليونيسا","Cádiz":"قادش","D.C. United":"دي سي يونايتد","Deportivo":"ديبورتيفو لاكورونيا","Dinamo Zagreb":"دينامو زغرب","Doncaster Rovers":"دونكاستر روفرز","Dover Athletic":"دوفر أثلتيك","Durban City":"ديربان سيتي","Eastleigh":"إيستلي","Eibar":"إيبار","Elche":"إلتشي","Eldense":"إلدينسي","Erzurum BB":"أرضروم سبور","Espanyol":"إسبانيول","Esperance Sportive de Tunis":"الترجي التونسي","Exeter City":"إكسيتر سيتي","Eyupspor":"أيوب سبور","F.C. København":"كوبنهاغن","FC Andorra":"أندورا","FC Cartagena":"كارتاخينا","FC Cincinnati":"سينسيناتي","FC Cologne":"كولن","FC Dallas":"دالاس","FC Halifax Town":"هاليفاكس تاون","FC Lugano":"لوغانو","FC Midtjylland":"ميتيولاند","FC Nordsjælland":"نورشيلاند","FC Thun":"ثون","FC Twente":"تفينتي","Ferencvaros":"فيرينتسفاروش","Feyenoord Rotterdam":"فينورد","Fleetwood Town":"فليتوود تاون","Forest Green Rovers":"فورست جرين","Gamba Osaka":"غامبا أوساكا","Gaziantep FK":"غازي عنتاب","Genclerbirligi":"غنتشلر بيرليغي","Getafe":"خيتافي","Gillingham":"جيلينجهام","Goztepe":"غوزتبه","Granada":"غرناطة","Grimsby Town":"جريمسبي تاون","Hajduk Split":"هايدوك سبليت","Harrogate Town":"هاروغيت تاون","Houston Dynamo FC":"هيوستن دينامو","Huddersfield Town":"هدرسفيلد تاون","Huesca":"وشقة","Inter Miami CF":"إنتر ميامي","Istanbul Basaksehir":"إسطنبول باشاك شهير","Jablonec":"يابلونيتس","Jagiellonia Bialystok":"ياغيلونيا بياويستوك","Johor Darul Ta'zim":"جوهور دار التعظيم","KAA Gent":"غينت","Kairat Almaty":"كايرات ألماتي","Kashima Antlers":"كاشيما أنتلرز","Kashiwa Reysol":"كاشيوا ريسول","Kasimpasa":"قاسم باشا","Kocaelispor":"كوجالي سبور","Konyaspor":"قونية سبور","KuPS Kuopio":"كوبس كوبيو","Kyoto Sanga":"كيوتو سانغا","LA Galaxy":"لوس أنجلوس غالاكسي","LAFC":"لوس أنجلوس","LASK Linz":"لاسك لينز","Las Palmas":"لاس بالماس","Le Havre AC":"لوهافر","Le Mans":"لومان","Lech Poznan":"لخ بوزنان","Leganés":"ليجانيس","Leicester City":"ليستر سيتي","Levante":"ليفانتي","Levski Sofia":"ليفسكي صوفيا","Leyton Orient":"ليتون أورينت","Lillestrom":"ليلستروم","Lincoln Red Imps":"لينكولن ريد إمبس","Lorient":"لوريان","Luton Town":"لوتون تاون","Macclesfield FC":"ماكليسفيلد","Maghreb As De Fès":"المغرب الفاسي","Mallorca":"مايوركا","Mansfield Town":"مانسفيلد تاون","Marine":"مارين","Milton Keynes Dons":"ميلتون كينز دونز","Minnesota United FC":"مينيسوتا يونايتد","Mirandés":"ميرانديس","Mjällby AIF":"ميالبي","Málaga":"ملقا","NEC Nijmegen":"نيميغن","NK Celje":"تسيليه","Nashville SC":"ناشفيل","New England Revolution":"نيو إنجلاند ريفولوشن","New York City FC":"نيويورك سيتي","Newcastle Jets":"نيوكاسل جيتس","Newport County":"نيوبورت كاونتي","Northampton Town":"نورثامبتون تاون","Notts County":"نوتس كاونتي","Numancia":"نومانسيا","OFI Crete":"أوفي كريت","Oldham Athletic":"أولدهام أثلتيك","Orlando City SC":"أورلاندو سيتي","Orlando Pirates":"أورلاندو بيراتس","Osasuna":"أوساسونا","Oxford City":"أوكسفورد سيتي","Oxford United":"أوكسفورد يونايتد","Pafos":"بافوس","Palermo":"باليرمو","Panathinaikos":"باناثينايكوس","Paris FC":"باريس إف سي","Peterborough United":"بيتربورو يونايتد","Philadelphia Union":"فيلادلفيا يونيون","Plymouth Argyle":"بليموث أرجايل","Pohang Steelers":"بوهانغ ستيلرز","Ponferradina":"بونفيرادينا","Port FC":"بورت","Port Vale":"بورت فايل","Portland Timbers":"بورتلاند تيمبرز","RB Salzburg":"سالزبورغ","RSB Berkane":"نهضة بركان","Racing Santander":"راسينج سانتاندير","Ratchaburi FC":"راتشابوري","Rayo Vallecano":"رايو فاييكانو","Reading":"ريدينغ","Real Oviedo":"ريال أوفييدو","Real Salt Lake":"ريال سالت ليك","Real Valladolid":"ريال بلد الوليد","Real Zaragoza":"ريال سرقسطة","Red Bull New York":"نيويورك ريد بولز","Red Star Belgrade":"النجم الأحمر","Riga FC":"ريغا","Rochdale":"روتشديل","Rotherham United":"روثرهام يونايتد","SC Paderborn 07":"بادربورن","SK Brann":"بران","SK Sturm Graz":"شتورم غراتس","Salford City":"سالفورد سيتي","Samsunspor":"صامسون سبور","San Diego FC":"سان دييغو","San Jose Earthquakes":"سان خوسيه إيرثكويكس","Scunthorpe United":"سكونثورب يونايتد","Seattle Sounders FC":"سياتل ساوندرز","Shanghai Port FC":"شنغهاي بورت","Sheffield Wednesday":"شيفيلد ونزدي","Shrewsbury Town":"شروزبري تاون","Simba SC":"سيمبا","Sint-Truidense":"سينت ترون","Slovan Bratislava":"سلوفان براتيسلافا","Sparta Prague":"سبارتا براغ","Sporting Gijón":"سبورتينغ خيخون","Sporting Kansas City":"سبورتينغ كانساس سيتي","St. Louis CITY SC":"سانت لويس","Stade Rennais":"رين","Stevenage":"ستيفيناج","Stockport County":"ستوكبورت كاونتي","Strasbourg":"ستراسبورغ","Sutton United":"ساتون يونايتد","Swindon Town":"سويندون تاون","Tenerife":"تينيريفي","Toronto FC":"تورونتو","Torreense":"تورينسي","Toulouse":"تولوز","Tranmere Rovers":"ترانمير روفرز","Troyes":"تروا","UD Logroñés":"لوغرونيس","Union St.-Gilloise":"سان جيلواز","Unionistas de Salamanca":"يونيونيستاس دي سالامانكا","Universitatea Craiova":"يونيفرسيتاتيا كرايوفا","Vancouver Whitecaps":"فانكوفر وايتكابس","Venezia":"فينيسيا","Viktoria Plzen":"فيكتوريا بلزن","Vissel Kobe":"فيسل كوبي","Walsall":"والسال","Wealdstone":"ويلدستون","Wigan Athletic":"ويجان أثلتيك","Wycombe Wanderers":"ويكومب واندرد","Yeovil Town":"يوفيل تاون","York City":"يورك سيتي","Hapoel Be'er":"هبوعيل بئر السبع","Harborough Town":"هاربورو تاون","Horoya":"هورويا","Guiseley":"غايزلي","Guijuelo":"غيخويلو","Gimnástica Torrelavega":"خيمناستيكا توريلافيجا","Kidderminster Harriers":"كيدرمينستر هاريرز","Kauno Zalgiris":"كاونو جالغيريس","AFC Rushden & Diamonds":"راشدن أند دايموندز","Salisbury FC":"سالزبوري","Sholing":"شولينغ","Stafford Rangers":"ستافورد رينجرز","Wimborne Town":"ويمبورن تاون","Worcester City":"ووستر سيتي","Cray Wanderers":"كراي واندرد","Plymouth Parkway":"بليموث باركواي","Alvechurch":"ألفي تشيرش","Mijas Las Lagunas":"ميخاس لاس لاغوناس","Atlético Calatayud":"أتلتيكو كالاتايود","CD Artistico Navalcarnero":"نافالكارنيرو","CD Extremadura":"إكستريمادورا","CD Laredo":"لاريدو","CD Minera":"مينيرا","CD Pamplona":"بامبلونا","CD Primeiro de Agosto":"بريميرو دي أغوستو","CD Sabadell":"ساباديل","CD Tarancon":"تارانكون","CD Varea":"فاريا","CE Europa":"أوروبا","CF Montréal":"مونتريال","CS Puertollano":"بويرتويانو","Coria":"كوريا","Coruxo":"كوروكسو","Covadonga":"كوفادونغا","Conquense":"كونكوينسي","Cieza":"ثييسا","Aguilas":"أغيلاس","Anaitasuna":"أنايتاسونا","Arosa":"أروسا","Antequera CF":"أنتقيرة","Inter D'Escaldes":"إنتر إسكالديش","Peña Sport":"بينيا سبورت","Poblense":"بوبلينسي","Portugalete":"بورتوغاليتي","Rayo Majadahonda":"رايو ماخاداهوندا","Real Jaen CF":"ريال خاين","Real Unión Irun":"ريال يونيون إيرون","Real Ávila":"ريال أبيلا","Reus FC Reddis":"ريوس","Ribadesella":"ريباديسيا","Salamanca UDS":"سالامانكا","San Sebastián de los Reyes":"سان سيباستيان دي لوس رييس","Sant Andreu":"سانت أندرو","Sestao":"سيستاو","Sporting Hortaleza":"سبورتينغ أوتاليسا","Tavernes de la Valldigna":"تابيرنيس دي لا فاليغنا","Trival Valderas":"تريفال فالديراس","UB Lebrijana":"ليبريخانا","Utebo":"أوتيبو","Xerez":"خيريز","Zamora CF":"زامورا","Petro de Luanda":"بترو دي لواندا","Wiliete SC":"ويليتي","Associação Black Bulls":"بلاك بولز","FC Nouadhibou":"نواذيبو","Red Arrows":"ريد أرووز","Young Africans":"يانغ أفريكانز","AS Maniema Union":"مانييما يونيون","ASKO Kara":"أسكو كارا","Douanes":"الدوان","Réal Bamako":"ريال باماكو","Amorebieta":"أموريبيتا","Egnatia":"إغناتيا","MC Alger":"مولودية الجزائر","UD Ourense":"أورينسي","Iberia 1999":"إيبيريا 1999","AFC Fylde":"إيه إف سي فايلد","AFC Hornchurch":"هورنشيرش","Amed SFK":"أمد سبور"};
(function(){
  if(!KS_AR_NAMES)return;
  var skip={SCRIPT:1,STYLE:1,TEXTAREA:1,INPUT:1,CODE:1,PRE:1,OPTION:1};
  function pass(root){
    if(!root||root.nodeType!==1&&root.nodeType!==9)return;
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),n,edits=[];
    while((n=w.nextNode())){
      var t=n.nodeValue;if(!t)continue;
      var p=n.parentNode;if(!p||skip[p.nodeName])continue;
      var s=t.trim();
      if(s.length<3||!/^[A-Za-z]/.test(s))continue;
      var ar=KS_AR_NAMES[s];
      if(ar)edits.push([n,t.replace(s,ar)]);
    }
    for(var i=0;i<edits.length;i++)edits[i][0].nodeValue=edits[i][1];
  }
  function boot(){
    pass(document.body);
    var queued=false;
    new MutationObserver(function(list){
      if(queued)return;queued=true;
      requestAnimationFrame(function(){queued=false;
        for(var i=0;i<list.length;i++){var t=list[i];
          if(t.type==="characterData"){var p=t.target.parentNode;if(p&&!skip[p.nodeName])pass(p);}
          else for(var j=0;j<t.addedNodes.length;j++)pass(t.addedNodes[j]);}
      });
    }).observe(document.body,{childList:true,subtree:true,characterData:true});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);
  else boot();
})();
/* end Arabic display names */
/* Team comparison: two teams side by side, counted only from the matches we hold.
 * Every number here comes from the same scoreboard rows the team pages count; a team
 * with no finished match is not compared on results at all. No projection, no season
 * totals, nothing invented. Deep link: #/compare?a=<comp>-<id>&b=<comp>-<id> */
(function(){
  var state={p:null,index:null,stats:null,at:null,a:null,b:null,pick:null,q:""};
  function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
  function compName(id){
    var comps=window.KS_LIVE&&window.KS_LIVE.COMPS||[];
    for(var i=0;i<comps.length;i++)if(comps[i].id===id)return comps[i].name||id;
    return id;
  }
  function load(){
    if(state.p)return state.p;
    state.p=Promise.all([
      fetch("team-index.json",{cache:"no-cache"}).then(function(r){return r.ok?r.json():null}).catch(function(){return null}),
      fetch("team-compare.json",{cache:"no-cache"}).then(function(r){return r.ok?r.json():null}).catch(function(){return null})
    ]).then(function(res){
      var idx=res[0],cmp=res[1],list=[];
      state.stats=cmp&&cmp.teams&&typeof cmp.teams==="object"?cmp.teams:{};
      state.at=cmp&&cmp.at?String(cmp.at):"";
      if(idx&&idx.teams&&typeof idx.teams==="object"){
        Object.keys(idx.teams).forEach(function(comp){
          (idx.teams[comp]||[]).forEach(function(t){
            var key=comp+"-"+String(t[0]);
            if(!state.stats[key])return;
            list.push({key:key,comp:comp,name:String(t[1]||""),crest:t[2]||null,recorded:state.stats[key][0]});
          });
        });
      }
      /* The same club can hold a page in more than one competition, so the richest
       * entry (the one with the most recorded matches) comes first for each name. */
      list.sort(function(x,y){
        var byName=x.name.localeCompare(y.name,"ar");
        return byName||(y.recorded-x.recorded);
      });
      state.index=list;
      state.loaded=true;
      return list;
    });
    return state.p;
  }
  function find(key){
    if(!key||!state.index)return null;
    for(var i=0;i<state.index.length;i++)if(state.index[i].key===key)return state.index[i];
    return null;
  }
  function readQuery(){
    var h=String(location.hash||""),q=h.indexOf("?"),out={};
    if(q<0)return out;
    h.slice(q+1).split("&").forEach(function(kv){
      var i=kv.indexOf("=");
      if(i<0)return;
      out[decodeURIComponent(kv.slice(0,i))]=decodeURIComponent(kv.slice(i+1));
    });
    return out;
  }
  function writeQuery(){
    var parts=[];
    if(state.a)parts.push("a="+encodeURIComponent(state.a.key));
    if(state.b)parts.push("b="+encodeURIComponent(state.b.key));
    var next="#/compare"+(parts.length?"?"+parts.join("&"):"");
    if(location.hash!==next)try{history.replaceState(null,"",next)}catch(_){}
  }
  function fmtAt(s){
    var d=new Date(String(s)+"T12:00:00Z");
    if(isNaN(d))return String(s);
    return new Intl.DateTimeFormat("ar-EG",{day:"numeric",month:"long",year:"numeric",timeZone:"Africa/Cairo"}).format(d);
  }
  function crest(team,cls){
    var box=el("span",cls||"cmp-crest");
    if(team&&team.crest){var im=el("img");im.src=team.crest;im.alt="";im.width=40;im.height=40;im.loading="lazy";im.decoding="async";box.appendChild(im)}
    return box;
  }
  function statLine(key){return state.stats[key]||null}
  function slotButton(slot){
    var team=state[slot];
    var b=el("button","cmp-pick"+(team?"":" cmp-pick--empty")+(state.pick===slot?" cmp-pick--on":""));
    b.type="button";
    b.setAttribute("data-slot",slot);
    b.appendChild(crest(team));
    var txt=el("span","cmp-picktext");
    txt.appendChild(el("b","cmp-pickname",team?team.name:"اختار فريق"));
    txt.appendChild(el("small","cmp-pickcomp",team?compName(team.comp):"اضغط للاختيار"));
    b.appendChild(txt);
    b.addEventListener("click",function(){state.pick=slot;state.q="";render()});
    return b;
  }
  function results(){
    var box=el("div","cmp-results");
    var q=state.q.trim();
    var rows=[],i;
    for(i=0;i<state.index.length;i++){
      var t=state.index[i];
      if(q&&t.name.indexOf(q)<0&&compName(t.comp).indexOf(q)<0)continue;
      rows.push(t);
      if(rows.length>=40)break;
    }
    if(!rows.length){box.appendChild(el("p","cmp-note","مفيش فريق بالاسم ده."));return box}
    rows.forEach(function(t){
      var b=el("button","cmp-row");
      b.type="button";
      b.appendChild(crest(t,"cmp-rowcrest"));
      var txt=el("span","cmp-rowtext");
      txt.appendChild(el("b","cmp-rownm",t.name));
      txt.appendChild(el("small","cmp-rowcomp",compName(t.comp)));
      b.appendChild(txt);
      b.addEventListener("click",function(){
        var slot=state.pick||"a",other=slot==="a"?"b":"a";
        state[slot]=t;
        if(state[other]&&state[other].key===t.key)state[other]=null;
        state.pick=null;state.q="";writeQuery();render();
      });
      box.appendChild(b);
    });
    return box;
  }
  function columnHeader(a,b){
    var row=el("div","cmp-cols");
    row.appendChild(el("b","cmp-colname",a.name));
    row.appendChild(el("b","cmp-colname",b.name));
    return row;
  }
  function formPills(form){
    var box=el("span","cmp-form");
    var words={"ف":"فوز","ت":"تعادل","خ":"خسارة"},cls={"ف":"w","ت":"د","خ":"l"};
    for(var i=0;i<form.length;i++){
      var ch=form.charAt(i);
      if(!words[ch])continue;
      box.appendChild(el("i","cmp-pill cmp-pill--"+cls[ch],words[ch]));
    }
    return box;
  }
  function signed(n){
    var b=el("b","cmp-num");
    var v=el("bdi");
    v.setAttribute("dir","ltr");
    v.textContent=(n>0?"+":"")+n;
    b.appendChild(v);
    return b;
  }
  function formRow(team,form){
    var row=el("div","cmp-formrow");
    var a=el("a","cmp-formteam",team.name);
    a.href="/team/"+encodeURIComponent(team.key)+"/";
    row.appendChild(a);
    row.appendChild(formPills(form));
    return row;
  }
  function compare(a,b){
    var box=el("div","cmp-out-inner"),sa=statLine(a.key),sb=statLine(b.key);
    var hasResults=sa[1]>0&&sb[1]>0;
    box.appendChild(columnHeader(a,b));
    var labels=["مباريات مسجلة","نتائج منتهية","فوز","تعادل","خسارة","أهداف له","أهداف عليه"];
    var table=el("ul","cmp-stats");
    labels.forEach(function(label,idx){
      if(idx>1&&!hasResults)return;
      var li=el("li","cmp-stat");
      li.appendChild(el("b","cmp-num",String(sa[idx])));
      li.appendChild(el("span","cmp-label",label));
      li.appendChild(el("b","cmp-num",String(sb[idx])));
      table.appendChild(li);
    });
    if(hasResults){
      var d=el("li","cmp-stat cmp-stat--diff");
      d.appendChild(signed(sa[5]-sa[6]));
      d.appendChild(el("span","cmp-label","فارق الأهداف"));
      d.appendChild(signed(sb[5]-sb[6]));
      table.appendChild(d);
    }
    box.appendChild(table);
    if(hasResults){
      var forms=el("div","cmp-forms");
      forms.appendChild(formRow(a,sa[7]));
      forms.appendChild(formRow(b,sb[7]));
      box.appendChild(forms);
    }else{
      var who=sa[1]>0?b.name:sb[1]>0?a.name:"الفريقين";
      box.appendChild(el("p","cmp-note","مفيش نتائج منتهية مسجلة لـ"+who+" في البيانات المتاحة، فمفيش مقارنة نتائج."));
    }
    box.appendChild(el("p","cmp-caption","الأرقام من المباريات المسجلة عندنا فقط، مش سجل الموسم الكامل"+(state.at?"، وآخر تحديث "+fmtAt(state.at):"")+"."));
    return box;
  }
  function render(){
    var root=document.getElementById("cmpRoot");
    if(!root)return;
    root.textContent="";
    if(!state.loaded){
      root.appendChild(el("p","cmp-note","تحميل بيانات الفرق…"));
      return;
    }
    if(!state.index.length){
      root.appendChild(el("p","cmp-note","مفيش بيانات فرق متاحة للمقارنة دلوقتي."));
      return;
    }
    var pickrow=el("div","cmp-pickrow");
    pickrow.appendChild(slotButton("a"));
    pickrow.appendChild(el("span","cmp-x","ضد"));
    pickrow.appendChild(slotButton("b"));
    root.appendChild(pickrow);
    if(state.pick){
      var panel=el("div","cmp-search");
      var input=el("input","cmp-input");
      input.type="search";
      input.setAttribute("placeholder","اكتب اسم الفريق");
      input.setAttribute("aria-label","بحث عن فريق");
      input.value=state.q;
      input.addEventListener("input",function(){
        state.q=input.value;
        var list=panel.querySelector(".cmp-results");
        if(list)panel.replaceChild(results(),list);
      });
      panel.appendChild(input);
      panel.appendChild(results());
      root.appendChild(panel);
    }
    if(state.a&&state.b&&state.a.key===state.b.key){
      root.appendChild(el("p","cmp-note","اختار فريقين مختلفين."));
      return;
    }
    if(state.a&&state.b){
      root.appendChild(compare(state.a,state.b));
    }else{
      root.appendChild(el("p","cmp-note","اختار فريقين من أي بطولة، والمقارنة بتتحسب من المباريات المسجلة عندنا بس."));
    }
  }
  window.KSCmpView=function(){
    var root=document.getElementById("cmpRoot");
    if(!root)return;
    var q=readQuery();
    load().then(function(list){
      if(!list.length){root.textContent="";root.appendChild(el("p","cmp-note","بيانات المقارنة مش متاحة دلوقتي."));return}
      if(q.a)state.a=find(q.a)||state.a;
      if(q.b)state.b=find(q.b)||state.b;
      render();
    });
  };
  /* The router above runs while this file is still being parsed, so the comparison
   * screen opens from here instead: once on load when the URL already points at it,
   * and on every later hash change that lands on it. */
  function onCompareRoute(){return /^#\/compare(?:[?]|$)/.test(String(location.hash||""))}
  window.addEventListener("hashchange",function(){if(onCompareRoute())window.KSCmpView()});
  if(onCompareRoute())window.KSCmpView();
})();
