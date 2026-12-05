/* KORASTINE: local-only notification settings (sound, goal alerts, per-favourite-team alerts).
   No push, no backend. Stored in localStorage key ks_notify_v1. */
(function () {
  "use strict";
  var KEY = "ks_notify_v1";
  function read() {
    var o = {};
    try { o = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { o = {}; }
    return { sound: o.sound !== false, goals: o.goals !== false, teams: (o.teams && typeof o.teams === "object") ? o.teams : {} };
  }
  function write(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); return true; } catch (e) { return false; } }
  function favs() { try { return window.KSFAV ? window.KSFAV.all() || [] : []; } catch (e) { return []; } }
  function favKeys(x) {
    var K = window.KSFAV, out = [];
    var k = x.k || (K && K.key ? K.key(x.n) : "");
    if (k) out.push(k);
    (x.a || []).forEach(function (z) { if (z && out.indexOf(z) < 0) out.push(z); });
    return out;
  }
  window.KSPREFS = {
    sound: function () { return read().sound; },
    goals: function () { return read().goals; },
    /* true when a team playing in this match is a favourite whose alert is switched on */
    teamAlert: function (home, away) {
      var p = read();
      if (!p.goals) return false;
      var K = window.KSFAV; if (!K || !K.key) return false;
      var h = K.key(home), a = K.key(away);
      return favs().some(function (x) {
        var id = x.k || K.key(x.n);
        if (p.teams[id] !== true) return false;
        var ks = favKeys(x);
        return ks.indexOf(h) >= 0 || ks.indexOf(a) >= 0;
      });
    }
  };

  var root = document.getElementById("ksNotifySettings");
  if (!root) return;
  var lastSig = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function permission() {
    if (!("Notification" in window)) return "unsupported";
    return Notification.permission; /* default | granted | denied */
  }
  function sw(label, hint, on, disabled, onToggle, id) {
    var row = el("div", "ksn-row");
    var txt = el("div", "ksn-txt");
    var lb = el("label", "ksn-label", label); lb.id = id + "-l";
    txt.appendChild(lb);
    if (hint) txt.appendChild(el("small", "ksn-hint", hint));
    var b = el("button", "ksn-switch" + (on ? " on" : ""));
    b.type = "button"; b.id = id;
    b.setAttribute("role", "switch");
    b.setAttribute("aria-checked", on ? "true" : "false");
    b.setAttribute("aria-labelledby", id + "-l");
    if (disabled) b.disabled = true;
    b.appendChild(el("i"));
    b.addEventListener("click", function () { onToggle(!(b.getAttribute("aria-checked") === "true")); });
    lb.addEventListener("click", function () { if (!b.disabled) b.click(); });
    row.appendChild(txt); row.appendChild(b);
    return row;
  }
  function testSound() {
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
      var c = new C(); if (c.resume) c.resume();
      var o = c.createOscillator(), g = c.createGain();
      o.type = "sine"; o.frequency.value = 680; g.gain.value = .07;
      o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .3);
      o.onended = function () { try { c.close(); } catch (e) {} };
      return true;
    } catch (e) { return false; }
  }

  function render() {
    var p = read(), perm = permission(), list = favs();
    var sig = JSON.stringify([p, perm, list.map(function (x) { return x.k || x.n; })]);
    if (sig === lastSig) return;
    lastSig = sig;
    var focusId = document.activeElement && root.contains(document.activeElement) ? document.activeElement.id : "";
    root.textContent = "";
    root.appendChild(el("h3", "ksn-title", "الإشعارات والصوت"));

    var card = el("div", "ksn-card");
    card.appendChild(sw("تنبيهات الأهداف", "إشعار وصوت عند هدف في الماتشات اللي فعّلت لها الجرس أو في فرقك المفضلة.", p.goals, false, function (v) { p.goals = v; write(p); lastSig = null; render(); }, "ksn-goals"));
    card.appendChild(sw("صوت الهدف", p.goals ? "نغمة قصيرة لما يتسجل هدف والصفحة مفتوحة." : "متوقف لأن تنبيهات الأهداف مقفولة.", p.sound, !p.goals, function (v) { p.sound = v; write(p); lastSig = null; render(); }, "ksn-sound"));
    var tr = el("div", "ksn-row");
    var tb = el("button", "ksn-btn", "جرّب الصوت"); tb.type = "button"; tb.id = "ksn-test";
    var tmsg = el("small", "ksn-hint", ""); tmsg.setAttribute("role", "status");
    tb.addEventListener("click", function () {
      if (!p.sound || !p.goals) { tmsg.textContent = "الصوت مقفول حاليًا."; return; }
      tmsg.textContent = testSound() ? "" : "المتصفح ده مش بيدعم تشغيل الصوت.";
    });
    tr.appendChild(tb); tr.appendChild(tmsg); card.appendChild(tr);

    var pr = el("div", "ksn-perm");
    var msg, btn = null;
    if (perm === "unsupported") msg = "المتصفح ده مش بيدعم إشعارات النظام. التنبيه هيظهر جوه الصفحة بس.";
    else if (perm === "denied") msg = "إشعارات المتصفح مقفولة من إعدادات الموقع في المتصفح. التنبيه هيظهر جوه الصفحة بس، وتقدر تفتحها من إعدادات الموقع.";
    else if (perm === "granted") msg = "إشعارات المتصفح: شغالة.";
    else { msg = "إشعارات المتصفح لسه ما اتفعّلتش."; btn = el("button", "ksn-btn", "تفعيل إشعارات المتصفح"); btn.type = "button"; btn.id = "ksn-perm";
      btn.addEventListener("click", function () {
        try { var r = Notification.requestPermission(function () {}); if (r && r.then) r.then(function () { lastSig = null; render(); }); } catch (e) {}
        setTimeout(function () { lastSig = null; render(); }, 600);
      }); }
    pr.appendChild(el("p", "ksn-hint" + (perm === "denied" || perm === "unsupported" ? " warn" : ""), msg));
    if (btn) pr.appendChild(btn);
    pr.appendChild(el("p", "ksn-hint", "التنبيهات بتشتغل والصفحة مفتوحة فقط. مفيش إشعارات وهي مقفولة."));
    card.appendChild(pr);
    root.appendChild(card);

    root.appendChild(el("h3", "ksn-title", "تنبيهات الفرق المفضلة"));
    var tc = el("div", "ksn-card");
    if (!list.length) {
      tc.appendChild(el("p", "ksn-hint", "مفيش فرق في المفضلة. ضيف فرق من زر «المفضلة» في صفحة المباريات وهتظهر هنا."));
    } else {
      list.forEach(function (x, i) {
        var id = x.k || (window.KSFAV && window.KSFAV.key ? window.KSFAV.key(x.n) : "");
        if (!id) return;
        var name = x.n || id;
        tc.appendChild(sw(name, null, p.teams[id] === true, !p.goals, function (v) { var q = read(); q.teams[id] = v; write(q); lastSig = null; render(); }, "ksn-team-" + i));
      });
      if (!p.goals) tc.appendChild(el("p", "ksn-hint", "فعّل تنبيهات الأهداف الأول عشان تشتغل تنبيهات الفرق."));
    }
    root.appendChild(tc);
    if (focusId) { var f = document.getElementById(focusId); if (f && !f.disabled) f.focus(); }
  }

  render();
  window.addEventListener("hashchange", function () { lastSig = null; setTimeout(render, 50); });
  window.addEventListener("storage", function () { lastSig = null; render(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { lastSig = null; render(); } });
  /* favourites load asynchronously (account sync), so re-check while the More view is open */
  setInterval(function () { var v = document.getElementById("view-more"); if (v && !v.hidden) render(); }, 1500);
})();
