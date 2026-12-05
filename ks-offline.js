/* KORASTINE: offline state + "update available" prompt. Live data stays network-only; nothing here caches data. */
(function () {
  "use strict";
  var LAST = "ks_last_ok_v1";
  var DATA = /\/(?:fixtures|egypt-fixtures|tv|tables)\.json(?:$|\?)|\/scoreboards(?:-slim)?\/\d{8}\.json(?:$|\?)|\/provider-data\/[a-z0-9.-]+\.json(?:$|\?)/;
  var failed = false, lastWrite = 0;

  function lastOk() { try { var n = Number(localStorage.getItem(LAST)); return n > 0 ? n : 0; } catch (e) { return 0; } }
  function markOk() {
    var n = Date.now(); failed = false;
    if (n - lastWrite < 5000) return;
    lastWrite = n;
    try { localStorage.setItem(LAST, String(n)); } catch (e) {}
    if (banner && !banner.hidden && navigator.onLine !== false) paint();
  }
  /* Observe data fetches (success time, network failure). Responses are passed through untouched. */
  if (window.fetch) {
    var orig = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var url = "";
      try { url = typeof input === "string" ? input : (input && input.url) || String(input); } catch (e) {}
      var isData = false;
      try { var u = new URL(url, location.href); isData = u.origin === location.origin && DATA.test(u.pathname + u.search); } catch (e) {}
      var p = orig(input, init);
      if (isData) p.then(function (r) { if (r && r.ok) markOk(); }, function () { failed = true; schedule(); });
      return p;
    };
  }

  function fmt(ts) {
    if (!ts) return "";
    var d = new Date(ts), now = new Date();
    try {
      if (d.toDateString() === now.toDateString()) return "اليوم " + d.toLocaleTimeString("ar-EG", { hour: "numeric", minute: "2-digit" });
      return d.toLocaleString("ar-EG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    } catch (e) { return d.toString(); }
  }

  var banner = null, msgEl, subEl, btn;
  function build() {
    if (banner) return;
    banner = document.createElement("div");
    banner.id = "ksOffline"; banner.className = "ks-offline"; banner.hidden = true;
    banner.setAttribute("role", "status"); banner.setAttribute("aria-live", "polite");
    var t = document.createElement("div"); t.className = "ks-offline-t";
    msgEl = document.createElement("b"); subEl = document.createElement("span");
    t.appendChild(msgEl); t.appendChild(subEl);
    btn = document.createElement("button"); btn.type = "button"; btn.className = "ks-offline-btn"; btn.textContent = "إعادة المحاولة";
    btn.addEventListener("click", retry);
    banner.appendChild(t); banner.appendChild(btn);
    var main = document.getElementById("main");
    if (main && main.parentNode) main.parentNode.insertBefore(banner, main); else document.body.insertBefore(banner, document.body.firstChild);
  }
  function paint() {
    build();
    var ts = lastOk();
    msgEl.textContent = "أنت غير متصل بالإنترنت";
    subEl.textContent = ts ? "آخر تحديث ناجح: " + fmt(ts) + ". النتائج الظاهرة قد تكون قديمة." : "لا يوجد تحديث ناجح محفوظ على هذا الجهاز بعد.";
  }
  function show() { build(); paint(); banner.hidden = false; document.documentElement.classList.add("ks-is-offline"); }
  function hide() { if (banner) banner.hidden = true; document.documentElement.classList.remove("ks-is-offline"); }

  var timer = null;
  function schedule() { clearTimeout(timer); timer = setTimeout(evaluate, 1200); }
  /* Offline = the browser says so, or data fetches failed and a tiny live probe also fails. */
  function probe() {
    return fetch("manifest.webmanifest?ks_probe=" + Date.now(), { cache: "no-store" }).then(function (r) { return !!(r && r.ok); }, function () { return false; });
  }
  function evaluate() {
    if (navigator.onLine === false) { show(); return; }
    if (!failed) { hide(); return; }
    probe().then(function (ok) { if (ok) { failed = false; hide(); } else show(); });
  }
  function retry() {
    btn.disabled = true; var old = btn.textContent; btn.textContent = "بنحاول…";
    probe().then(function (ok) {
      btn.disabled = false; btn.textContent = old;
      if (ok) { hide(); try { location.reload(); } catch (e) {} }
      else { subEl.textContent = "لسه مفيش اتصال. " + (lastOk() ? "آخر تحديث ناجح: " + fmt(lastOk()) + "." : "لا يوجد تحديث ناجح محفوظ بعد."); }
    });
  }
  window.addEventListener("offline", function () { show(); });
  window.addEventListener("online", function () { failed = false; evaluate(); probe().then(function (ok) { if (ok) { hide(); try { location.reload(); } catch (e) {} } }); });
  if (navigator.onLine === false) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", show); else show(); }

  /* ---- install button (opt-in): nothing is shown or prompted until the user taps ---- */
  (function () {
    var box = document.getElementById("ksInstall");
    if (!box) return;
    var dp = null;
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    function standalone() { return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true; }
    function mk(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
    function paint() {
      box.textContent = "";
      if (standalone() || (!dp && !ios)) { box.hidden = true; return; }
      box.hidden = false;
      box.appendChild(mk("h3", "ksn-title", "تثبيت التطبيق"));
      var card = mk("div", "ksn-card"), pr = mk("div", "ksn-perm");
      if (dp) {
        pr.appendChild(mk("p", "ksn-hint", "ثبّت كورهسطين على شاشتك الرئيسية عشان يفتح زي أي تطبيق."));
        var b = mk("button", "ksn-btn", "تثبيت التطبيق"); b.type = "button"; b.id = "ksn-install";
        b.addEventListener("click", function () {
          var ev = dp; if (!ev) return; dp = null; paint();
          try { ev.prompt(); } catch (e) {}
        });
        pr.appendChild(b);
      } else {
        pr.appendChild(mk("p", "ksn-hint", "على الآيفون: اضغط زر المشاركة في Safari ثم «إضافة إلى الشاشة الرئيسية»."));
      }
      card.appendChild(pr); box.appendChild(card);
    }
    window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); dp = e; paint(); });
    window.addEventListener("appinstalled", function () { dp = null; paint(); });
    paint();
  })();

  /* ---- service worker update prompt ---- */
  if (!("serviceWorker" in navigator)) return;
  var toast = null;
  function showUpdate(worker) {
    if (toast) return;
    toast = document.createElement("div");
    toast.className = "ks-update"; toast.setAttribute("role", "alert");
    var s = document.createElement("span"); s.textContent = "فيه نسخة جديدة من كورهسطين.";
    var b = document.createElement("button"); b.type = "button"; b.className = "ks-update-btn"; b.textContent = "تحديث الآن";
    b.addEventListener("click", function () { b.disabled = true; b.textContent = "بنحدّث…"; try { worker.postMessage({ type: "KS_SKIP_WAITING" }); } catch (e) { location.reload(); } });
    var x = document.createElement("button"); x.type = "button"; x.className = "ks-update-x"; x.textContent = "لاحقًا"; x.setAttribute("aria-label", "إخفاء");
    x.addEventListener("click", function () { toast.remove(); toast = null; });
    toast.appendChild(s); toast.appendChild(b); toast.appendChild(x);
    document.body.appendChild(toast);
  }
  function watch(reg) {
    if (!reg) return;
    if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
    reg.addEventListener("updatefound", function () {
      var w = reg.installing; if (!w) return;
      w.addEventListener("statechange", function () { if (w.state === "installed" && navigator.serviceWorker.controller) showUpdate(w); });
    });
    var check = function () { try { reg.update().catch(function () {}); } catch (e) {} };
    document.addEventListener("visibilitychange", function () { if (!document.hidden) check(); });
    setInterval(check, 30 * 60 * 1000);
  }
  /* Tell a installing worker this page understands the prompt, so it may wait instead of skipping. */
  navigator.serviceWorker.addEventListener("message", function (e) {
    if (e.data && e.data.type === "KS_PING" && e.ports && e.ports[0]) e.ports[0].postMessage({ type: "KS_PROMPT_READY" });
  });
  window.addEventListener("load", function () {
    setTimeout(function () { navigator.serviceWorker.getRegistration().then(watch).catch(function () {}); }, 800);
  });
})();
