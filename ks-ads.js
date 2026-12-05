// KORASTINE ad slots (stage 7: prepared, not activated).
//
// Off means silent: while KS_ADS_CONFIG.enabled is false this script renders
// nothing, reserves no space and performs no network activity of any kind —
// no injected script, no image, no beacon, not even a conditional one.
// This file intentionally contains no URL; the network loader URL only ever
// enters the site through ads-config.js at activation time.
(function () {
  "use strict";
  var cfg = self.KS_ADS_CONFIG || {};
  var slots = document.querySelectorAll(".ks-ad-slot");

  if (!cfg.enabled || !cfg.publisherId || !cfg.scriptUrl) {
    // Inert path: make sure every slot stays hidden and empty, then stop.
    for (var i = 0; i < slots.length; i++) {
      slots[i].hidden = true;
      while (slots[i].firstChild) slots[i].removeChild(slots[i].firstChild);
    }
    return;
  }

  // Activation path (unreachable while the config switch is off).
  // Reserved height is applied only now, so activation never shifts layout.
  var heights = { scores: 250, news: 250, match: 250 };
  for (var j = 0; j < slots.length; j++) {
    var slot = slots[j];
    var kind = slot.getAttribute("data-ks-ad-slot") || "";
    slot.style.minHeight = (heights[kind] || 250) + "px";
    var ins = document.createElement("ins");
    ins.className = "adsbygoogle";
    ins.style.display = "block";
    ins.setAttribute("data-ad-client", cfg.publisherId);
    ins.setAttribute("data-ad-slot-name", kind);
    ins.setAttribute("data-ad-format", "auto");
    ins.setAttribute("data-full-width-responsive", "true");
    slot.appendChild(ins);
    slot.hidden = false;
  }
  var s = document.createElement("script");
  s.async = true;
  s.crossOrigin = "anonymous";
  s.src = cfg.scriptUrl;
  document.head.appendChild(s);
  if (self.adsbygoogle && self.adsbygoogle.push) {
    for (var k = 0; k < slots.length; k++) {
      try { self.adsbygoogle.push({}); } catch (e) { /* slot not filled yet */ }
    }
  }
})();
