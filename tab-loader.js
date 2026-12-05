/* Loads the tab scripts (predictions, highlights, dressing room) off the first-row critical path.
   Starts immediately when the URL already points at one of those tabs or when the user switches to one
   (hashchange), otherwise right after the first match row is painted, or at the load event, or after
   3 s, whichever comes first. Order is preserved (async=false), each script is injected once.
   Same-origin external file, so it works under the CSP (script-src 'self', no inline scripts). */
(function(){
  var list=["predict.js?v=137","highlights.js?v=127","lockers.js?v=99"],started=false;
  function go(){
    if(started)return;started=true;
    window.removeEventListener("hashchange",onHash);
    list.forEach(function(src){var s=document.createElement("script");s.src=src;s.async=false;document.body.appendChild(s)});
  }
  function tabHash(){return /^#\/(?:predict|highlights|lockers)(?:\/|$)/.test(location.hash)}
  function onHash(){if(tabHash())go()}
  if(tabHash()||document.readyState==="complete"){go();return}
  window.addEventListener("hashchange",onHash);
  window.addEventListener("load",go);
  setTimeout(go,3000);
  // As soon as the first match row is painted the critical path is done: load the tab code then.
  try{
    var mo=new MutationObserver(function(){if(document.querySelector(".match-row")){mo.disconnect();go()}});
    mo.observe(document.documentElement,{childList:true,subtree:true});
  }catch(_){}
})();
