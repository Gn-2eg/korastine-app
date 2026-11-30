
/* منع الكليك يمين واختصارات المطور (بيوقف المستخدم العادي بس) */
(function () {
  document.addEventListener("contextmenu", function (e) { e.preventDefault(); }, true);
  document.addEventListener("keydown", function (e) {
    var k = (e.key || "").toLowerCase();
    if (k === "f12") { e.preventDefault(); e.stopPropagation(); return false; }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (k === "i" || k === "j" || k === "c")) { e.preventDefault(); e.stopPropagation(); return false; }
    if ((e.ctrlKey || e.metaKey) && k === "u") { e.preventDefault(); e.stopPropagation(); return false; }
  }, true);
})();


(function(){var b=document.getElementById('themeBtn');if(!b)return;
function cur(){return document.documentElement.getAttribute('data-theme')==='light'?'light':'dark'}
function paint(){var l=cur()==='light';b.textContent=l?'🌙':'☀';b.setAttribute('aria-label',l?'الوضع الغامق':'الوضع الفاتح');b.title=l?'الوضع الغامق':'الوضع الفاتح'}
b.addEventListener('click',function(){var n=cur()==='light'?'dark':'light';
 if(n==='light'){document.documentElement.setAttribute('data-theme','light')}else{document.documentElement.removeAttribute('data-theme')}
 try{localStorage.setItem('ks_theme',n)}catch(e){}paint()});
paint()})();
