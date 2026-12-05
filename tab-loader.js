/* Loads the tab scripts (predictions, highlights, dressing room) after the load event so the
   first match row is not blocked by code for tabs the user has not opened yet.
   Order is preserved (async=false). Script URLs and versions are the ones the service worker caches.
   CSP-safe: external same-origin script, no inline code. */
(function(){
  var list=["predict.js?v=135","highlights.js?v=126","lockers.js?v=99"];
  function go(){list.forEach(function(src){var s=document.createElement("script");s.src=src;s.async=false;document.body.appendChild(s)})}
  if(document.readyState==="complete")go();else window.addEventListener("load",go);
})();
