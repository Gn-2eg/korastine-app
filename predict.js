/* التوقعات: لعبة توقع نتايج الماتشات. كل حاجة بتتخزن على جهاز المستخدم (localStorage)، من غير تسجيل دخول. */
(function () {
  var L = window.KS_LIVE;
  var root = document.getElementById("predictRoot");
  if (!L || !root) return;
  // A signed-in account never reads or awards guest-only predictions.
  function signedIn(){try{var s=JSON.parse(sessionStorage.getItem("ks_account_session_v1")||"null");return !!(s&&s.token&&!s.recovery&&s.expires>Date.now()+15000)}catch(e){return false}}
  if(signedIn()){
    var modulePromise=null;
    function openAccount(){if(location.hash!=="#/predict")return;root.textContent="بنحمّل توقعات حسابك…";if(!modulePromise)modulePromise=import("./login/prediction-ui.js?v=137");modulePromise.then(function(m){if(location.hash==="#/predict")m.mount(root)}).catch(function(){root.textContent="تعذر تحميل نظام التوقعات. حدّث الصفحة."})}
    window.addEventListener("hashchange",function(){if(location.hash==="#/predict")openAccount();else if(modulePromise)modulePromise.then(function(m){m.unmount()}).catch(function(){})});
    window.addEventListener("pageshow",function(e){if(e.persisted){if(!signedIn())location.reload();else openAccount()}});
    openAccount();return;
  }
  window.addEventListener("pageshow",function(e){if(e.persisted&&signedIn())location.reload()});


  var KEY = "ks_pred_v1";
  var AR = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[+d]; }); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // Keep the original v1 data intact; write each changed record to its own key.
  var RECORD = KEY + ":record:", NAME = KEY + ":name";
  function validScore(v) { return typeof v === "number" && Number.isInteger(v) && v >= 0; }
  function validPrediction(p) {
    return p && typeof p === "object" && ["1", "2", "X"].indexOf(p.o) >= 0 &&
      Number.isFinite(p.date) && typeof p.comp === "string" && typeof p.home === "string" && typeof p.away === "string" &&
      ((p.h == null && p.a == null) || (validScore(p.h) && validScore(p.a) && p.h <= 20 && p.a <= 20));
  }
  function cleanRecord(p) {
    if (!validPrediction(p)) return null;
    if (p.res != null && (!validScore(p.res.hs) || !validScore(p.res.as) ||
      [0, 1, 3].indexOf(p.res.pts) < 0 || typeof p.res.ok !== "boolean" || typeof p.res.exact !== "boolean")) {
      p = Object.assign({}, p); delete p.res;
    }
    return p;
  }
  function readState() {
    var s = { name: "", preds: Object.create(null) };
    try {
      var old = JSON.parse(localStorage.getItem(KEY) || "null");
      if (old && typeof old.name === "string") s.name = old.name;
      if (old && old.preds && typeof old.preds === "object") Object.keys(old.preds).forEach(function(k) {
        var p = cleanRecord(old.preds[k]); if (p) s.preds[k] = p;
      });
    } catch (_) {} // A corrupt legacy record must not hide independent records.
    try {
      var name = localStorage.getItem(NAME); if (name !== null) s.name = name;
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i); if (!key || key.indexOf(RECORD) !== 0) continue;
        try { var p = cleanRecord(JSON.parse(localStorage.getItem(key))); if (p) s.preds[key.slice(RECORD.length)] = p; } catch (_) {}
      }
    } catch (_) {}
    return s;
  }
  var S = readState();
  function saveName(name) {
    try { localStorage.setItem(NAME, name); S = readState(); return true; } catch (_) { return false; }
  }
  function saveRecord(k, p) {
    try { localStorage.setItem(RECORD + k, JSON.stringify(p)); S = readState(); return true; } catch (_) { return false; }
  }

  var compName = {};
  L.COMPS.forEach(function (c) { compName[c.id] = c.name; });

  var off = 0, matches = [], status = "", editing = {}, loadId = 0, lastKey = "";
  function dayDate(o) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + o); return d; }
  function legacyKey(m) { return m.comp + "|" + m.home + "|" + m.away + "|" + L.dkey(new Date(m.date)); }
  function stableKey(m) {
    var source = m.source || (m.eid != null ? "espn" : "");
    var id = m.sourceId != null ? m.sourceId : m.eid;
    return source && id != null && String(id) !== "" ? "id|" + m.comp + "|" + source + "|" + id : null;
  }
  function mkey(m) {
    var stable = stableKey(m), old = legacyKey(m);
    if (stable && S.preds[stable]) return stable;
    if (S.preds[old]) return old;
    if (stable) { var aliases = Object.keys(S.preds).filter(function(k){return S.preds[k].matchKey===stable;}); if (aliases.length===1) return aliases[0]; }
    return stable || old;
  }
  function sign(h, a) { return h > a ? "1" : h < a ? "2" : "X"; }
  function hhmm(ts) { try { return new Date(ts).toLocaleTimeString("ar-EG", { hour: "numeric", minute: "2-digit" }); } catch (e) { return ""; } }
  function small(src) {
    if (!src) return null;
    var mm = /^https:\/\/a\.espncdn\.com(\/i\/(?:team|league)logos\/[^?]+?\.png)$/.exec(src);
    if (mm) src = "https://a.espncdn.com/combiner/i?img=" + mm[1] + "&w=72&h=72";
    var i = el("img", "pd-logo"); i.src = src; i.alt = ""; i.loading = "lazy"; i.decoding = "async";
    i.addEventListener("error", function () { if (i.parentNode) i.parentNode.removeChild(i); });
    return i;
  }

  /* ---------- النقط ---------- */
  var PTS_EXACT = 3, PTS_RESULT = 1;
  function grade(p, hs, as) {
    var ok = p.o === sign(hs, as);
    var exact = p.h != null && p.h === hs && p.a === as;
    return { hs: hs, as: as, ok: ok, exact: exact, pts: exact ? PTS_EXACT : ok ? PTS_RESULT : 0 };
  }
  function settle(list) {
    S = readState();
    var changed = false;
    list.forEach(function (m) {
      var k = mkey(m), p = S.preds[k];
      if (!p) return;
      var sid = stableKey(m);
      if (sid && !p.matchKey) { var linked = Object.assign({},p,{matchKey:sid}); if(saveRecord(k,linked))p=linked; }
      if (m.status !== "ft" || !validScore(m.hs) || !validScore(m.as)) return;
      // Recompute from the current final score, rather than adding another reward.
      // Existing score semantics are preserved; shootout rules are unchanged.
      if (p.res && p.res.hs === m.hs && p.res.as === m.as) return;
      var next = Object.assign({}, p, { date: m.date, res: grade(p, m.hs, m.as) });
      if (saveRecord(k, next)) changed = true;
    });
    if (changed) { paintProfile(); paintBoard(); }
  }
  function stats() {
    var t = { pts: 0, n: 0, done: 0, ok: 0, exact: 0 };
    Object.keys(S.preds).forEach(function (k) {
      var p = S.preds[k]; t.n++;
      if (p.res) { t.done++; t.pts += p.res.pts; if (p.res.ok) t.ok++; if (p.res.exact) t.exact++; }
    });
    return t;
  }

  /* توقعات قديمة لسه ما اتحسبتش: نجيب نتايج يومها */
  var settleAttempt = Object.create(null);
  function settleOld() {
    var today = L.dkey(new Date()), days = Object.create(null), selected=L.dkey(dayDate(off));
    Object.keys(S.preds).forEach(function (k) {
      var p = S.preds[k];
      if (!p.date || (p.res && Date.now() - p.date > 7 * 86400000)) return;
      var dk = L.dkey(new Date(p.date));
      if(dk!==selected&&(dk<today||Date.now()-p.date>3*3600000)){
        var day=days[dk]||(days[dk]={date:p.date,pending:false});
        if(!p.res)day.pending=true;
      }
    });
    Object.keys(days).sort(function(a,b){return (settleAttempt[a]||0)-(settleAttempt[b]||0)||Number(days[b].pending)-Number(days[a].pending)||days[a].date-days[b].date;}).slice(0, 6).forEach(function (dk) {
      settleAttempt[dk]=Date.now();
      var d = new Date(days[dk].date); d.setHours(12, 0, 0, 0);
      L.loadDay(d, false).then(function (r) { settle(r.matches); paintProfile(); }).catch(function () {});
    });
  }

  /* ---------- الشاشة ---------- */
  var profileBox, listBox, boardBox;
  function build() {
    root.innerHTML = "";
    profileBox = listBox = boardBox = null;
    if (!S.name) { buildJoin(); return; }
    profileBox = el("div", "pd-profile"); root.appendChild(profileBox);
    var strip = el("div", "pd-days");
    [["اليوم", 0], ["بكرة", 1]].forEach(function (d) {
      var b = el("button", "pd-day" + (off === d[1] ? " on" : ""), d[0]); b.type = "button";
      b.addEventListener("click", function () { off = d[1]; editing = {}; build(); refresh(false); });
      strip.appendChild(b);
    });
    root.appendChild(strip);
    root.appendChild(el("p", "pd-rule", "اختار الفائز أو اكتب النتيجة بالظبط. توقع النتيجة الصح = ١ نقطة، والنتيجة بالظبط = ٣ نقط. التوقع بيتقفل مع صافرة البداية."));
    listBox = el("div", "pd-list"); root.appendChild(listBox);
    boardBox = el("div", "pd-board"); root.appendChild(boardBox);
    paintProfile(); paintBoard(); paintList();
  }

  function buildJoin() {
    var box = el("div", "pd-join");
    box.appendChild(el("h3", null, "العب وتوقّع"));
    box.appendChild(el("p", null, "اكتب اسم مستعار (من غير تسجيل دخول) وابدأ توقع نتايج ماتشات النهاردة وبكرة. النقط بتتحسب لوحدها لما الماتش يخلص."));
    var inp = el("input", "pd-name"); inp.type = "text"; inp.maxLength = 16; inp.placeholder = "اسمك المستعار"; inp.setAttribute("aria-label", "الاسم المستعار");
    var go = el("button", "pd-btn", "ابدأ"); go.type = "button";
    function ok() { var v = inp.value.trim().replace(/\s+/g, " "); if (v.length < 2) { inp.focus(); return; } if (!saveName(v)) { window.alert("تعذر حفظ الاسم على الجهاز."); return; } build(); refresh(false); }
    go.addEventListener("click", ok);
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") ok(); });
    box.appendChild(inp); box.appendChild(go);
    root.appendChild(box);
  }

  function paintProfile() {
    if (!profileBox) return;
    var t = stats();
    profileBox.innerHTML = "";
    var top = el("div", "pd-ptop");
    top.appendChild(el("b", "pd-pname", S.name));
    var ren = el("button", "pd-link", "غيّر الاسم"); ren.type = "button";
    ren.addEventListener("click", function () {
      var v = (window.prompt("الاسم المستعار الجديد", S.name) || "").trim().replace(/\s+/g, " ").slice(0, 16);
      if (v.length >= 2) { if (!saveName(v)) { window.alert("تعذر حفظ الاسم على الجهاز."); return; } paintProfile(); paintBoard(); }
    });
    top.appendChild(ren);
    profileBox.appendChild(top);
    var row = el("div", "pd-stats");
    [[ar(t.pts), "نقطة"], [ar(t.n), "توقع"], [ar(t.ok), "نتيجة صح"], [ar(t.exact), "نتيجة بالظبط"]].forEach(function (x) {
      var c = el("div", "pd-stat"); c.appendChild(el("b", null, x[0])); c.appendChild(el("span", null, x[1])); row.appendChild(c);
    });
    profileBox.appendChild(row);
  }

  function paintBoard() {
    if (!boardBox) return;
    var t = stats();
    boardBox.innerHTML = "";
    boardBox.appendChild(el("h3", null, "المتصدرين"));
    var r = el("div", "pd-lb-row me");
    r.appendChild(el("span", "pd-rank", "١"));
    r.appendChild(el("span", "pd-lb-name", S.name + " (انت)"));
    r.appendChild(el("b", null, ar(t.pts) + " نقطة"));
    boardBox.appendChild(r);
    boardBox.appendChild(el("p", "pd-note", "الترتيب ده على جهازك بس. الترتيب المشترك بين كل اللاعبين محتاج قاعدة بيانات مشتركة ولسه مش متوصلة، فمفيش لاعبين تانيين بيظهروا هنا دلوقتي."));
  }

  function pickText(p, m) {
    var o = p.h != null ? sign(p.h, p.a) : p.o;
    var s = o === "1" ? "فوز " + m.home : o === "2" ? "فوز " + m.away : "تعادل";
    if (p.h != null) s += " (" + ar(p.h) + " - " + ar(p.a) + ")";
    return s;
  }

  function card(m) {
    var k = mkey(m), p = S.preds[k];
    var open = m.status === "upcoming" && m.date > Date.now();
    var c = el("article", "pdc" + (m.status === "live" ? " live" : "") + (m.status === "ft" ? " ft" : ""));
    var head = el("div", "pdc-head");
    head.appendChild(el("span", "pdc-comp", compName[m.comp] || ""));
    var tm = el("span", "pdc-time");
    tm.appendChild(el("i", "pdc-clock"));
    tm.appendChild(el("span", null, m.status === "live" ? "مباشر" : m.status === "ft" ? "انتهت" : L.statusLabel(m.status) || hhmm(m.date)));
    head.appendChild(tm);
    c.appendChild(head);

    if (!open) {
      var rb = el("div", "pdc-body closed");
      function t2(name, logo, cls) {
        var t = el("div", "pdc-tile " + (cls || ""));
        var box = el("div", "pdc-logobox"); var lg = small(logo); if (lg) box.appendChild(lg);
        t.appendChild(box); t.appendChild(el("div", "pdc-name", name)); return t;
      }
      var midc = el("div", "pdc-mid");
      var hasScore = validScore(m.hs) && validScore(m.as);
      midc.appendChild(el("div", "pdc-vs", hasScore ? ar(m.hs) + " - " + ar(m.as) : "VS"));
      rb.appendChild(t2(m.home, m.homeLogo)); rb.appendChild(midc); rb.appendChild(t2(m.away, m.awayLogo, "away"));
      c.appendChild(rb);
      var foot = el("div", "pdc-foot");
      if (L.statusLabel(m.status)) { if (p) foot.appendChild(el("span", null, "توقعك: " + pickText(p, m))); foot.appendChild(el("span", "pd-muted", L.statusLabel(m.status) + "، مفيش توقعات جديدة.")); }
      else if (!p) foot.appendChild(el("span", "pd-muted", "ما توقعتش الماتش ده."));
      else {
        foot.appendChild(el("span", null, "توقعك: " + pickText(p, m)));
        if (p.res) {
          var pill = el("b", "pd-res " + (p.res.exact ? "x" : p.res.ok ? "ok" : "no"), p.res.pts ? "+" + ar(p.res.pts) + (p.res.exact ? " بالظبط" : " نتيجة صح") : "غلط");
          foot.appendChild(pill);
        } else foot.appendChild(el("span", "pd-muted", m.status === "live" ? "لسه بيتلعب" : "في انتظار النتيجة"));
      }
      c.appendChild(foot);
      return c;
    }

    if (p && !editing[k]) {
      var f2 = el("div", "pdc-foot");
      f2.appendChild(el("span", null, "توقعك: " + pickText(p, m)));
      var ed = el("button", "pd-link", "عدّل"); ed.type = "button";
      ed.addEventListener("click", function () { editing[k] = true; paintList(); });
      f2.appendChild(ed); c.appendChild(f2);
      return c;
    }

    var st = { o: p ? (p.h != null ? sign(p.h, p.a) : p.o) : null, h: p && p.h != null ? +p.h : null, a: p && p.a != null ? +p.a : null };

    var body = el("div", "pdc-body");
    function tile(name, logo, code) {
      var t = el("button", "pdc-tile"); t.type = "button";
      var box = el("div", "pdc-logobox"); var lg = small(logo); if (lg) box.appendChild(lg);
      t.appendChild(box);
      t.appendChild(el("div", "pdc-name", name));
      var lab = el("div", "pdc-lab", "فوز");
      t.appendChild(lab);
      t.addEventListener("click", function () {
        st.o = code;
        if (st.h != null && st.a != null && sign(st.h, st.a) !== code) { st.h = null; st.a = null; }
        mark();
      });
      return { el: t, lab: lab };
    }
    var homeT = tile(m.home, m.homeLogo, "1");
    var awayT = tile(m.away, m.awayLogo, "2");
    var mid = el("div", "pdc-mid");
    mid.appendChild(el("div", "pdc-vs", "VS"));
    var draw = el("button", "pdc-draw", "تعادل"); draw.type = "button";
    draw.addEventListener("click", function () { st.o = "X"; st.h = null; st.a = null; mark(); });
    mid.appendChild(draw);
    body.appendChild(homeT.el); body.appendChild(mid); body.appendChild(awayT.el);
    c.appendChild(body);

    var srow = el("div", "pdc-scorerow");
    var slab = el("span", "pdc-scorelab");
    slab.appendChild(el("i", "pdc-target"));
    slab.appendChild(el("span", null, "توقع النتيجة الدقيقة"));
    srow.appendChild(slab);
    var steps = el("div", "pdc-steps"), scoreLabels = {};
    function stepper(code, val, name) {
      var g = el("div", "pdc-step");
      var mi = el("button", "pdc-sbtn", "−"); mi.type = "button";
      mi.setAttribute("aria-label", "أنقص " + name);
      var v = el("b", "pdc-val", val == null ? "–" : ar(val)); scoreLabels[code] = v;
      var pl = el("button", "pdc-sbtn", "+"); pl.type = "button";
      pl.setAttribute("aria-label", "زوّد " + name);
      function set(d) {
        var cur = code === "h" ? st.h : st.a;
        var nv = cur == null ? (d > 0 ? 1 : 0) : Math.max(0, Math.min(20, cur + d));
        if (code === "h") st.h = nv; else st.a = nv;
        v.textContent = ar(nv);
        if (st.h != null && st.a != null) st.o = sign(st.h, st.a);
        mark();
      }
      mi.addEventListener("click", function () { set(-1); });
      pl.addEventListener("click", function () { set(1); });
      g.appendChild(mi); g.appendChild(v); g.appendChild(pl);
      return g;
    }
    steps.appendChild(stepper("h", st.h, m.home));
    steps.appendChild(el("span", "pdc-colon", ":"));
    steps.appendChild(stepper("a", st.a, m.away));
    srow.appendChild(steps);
    c.appendChild(srow);

    var sv = el("button", "pdc-btn", "ثبّت توقعي");
    sv.type = "button";
    function mark() {
      homeT.el.classList.toggle("on", st.o === "1");
      awayT.el.classList.toggle("on", st.o === "2");
      draw.classList.toggle("on", st.o === "X");
      homeT.lab.textContent = st.o === "1" ? "اختيارك ✓" : "فوز";
      awayT.lab.textContent = st.o === "2" ? "اختيارك ✓" : "فوز";
      scoreLabels.h.textContent = st.h == null ? "–" : ar(st.h);
      scoreLabels.a.textContent = st.a == null ? "–" : ar(st.a);
      sv.disabled = !st.o;
    }
    sv.addEventListener("click", function () {
      if (!st.o || m.date <= Date.now()) { paintList(); return; }
      var one = st.h != null && st.a != null;
      var h = one ? Math.max(0, Math.min(20, Math.floor(st.h))) : null;
      var a = one ? Math.max(0, Math.min(20, Math.floor(st.a))) : null;
      var n = { o: one ? sign(h, a) : st.o, h: h, a: a, t: Date.now(), date: m.date, comp: m.comp, home: m.home, away: m.away, matchKey: stableKey(m) };
      if (!saveRecord(k, n)) { window.alert("تعذر حفظ التوقع على الجهاز. حاول مرة أخرى."); return; }
      delete editing[k]; paintProfile(); paintBoard(); paintList();
    });
    mark();
    c.appendChild(sv);
    return c;
  }

  function paintList() {
    if (!listBox) return;
    var keep = window.pageYOffset;
    listBox.innerHTML = "";
    if (status) { listBox.appendChild(el("p", "pd-empty", status)); return; }
    var list = matches.filter(function (m) { return !L.statusLabel(m.status) || S.preds[mkey(m)]; });
    if (!list.length) { listBox.appendChild(el("p", "pd-empty", "مفيش ماتشات في اليوم ده.")); return; }
    list.forEach(function (m) { listBox.appendChild(card(m)); });
    window.scrollTo(0, keep);
  }

  function refresh(force) {
    var my = ++loadId;
    if (!matches.length) { status = "بنحمّل الماتشات…"; paintList(); }
    L.loadDay(dayDate(off), !!force).then(function (r) {
      if (my !== loadId) return;
      matches = r.matches.slice().sort(function (a, b) { return a.date - b.date; });
      status = "";
      settle(matches); paintProfile();
      var sig = matches.map(function (m) { return mkey(m) + m.status + m.hs + m.as; }).join(",") + Object.keys(editing).join(",");
      var ae = document.activeElement;
      if (ae && listBox && listBox.contains(ae) && ae.tagName === "INPUT") return;
      if (sig !== lastKey) { lastKey = sig; paintList(); }
    }).catch(function () { if (my === loadId) { status = "مقدرتش أجيب الماتشات. جرّب تاني."; paintList(); } });
  }

  function active() { return location.hash === "#/predict" && !document.hidden; }
  function show() { S = readState(); build(); matches = []; lastKey = ""; refresh(false); settleOld(); }
  window.addEventListener("hashchange", function () { if (location.hash === "#/predict") show(); });
  window.addEventListener("storage", function(e) {
    if (e.key === null || e.key === KEY || e.key === NAME || (e.key && e.key.indexOf(RECORD) === 0)) {
      S = readState(); paintProfile(); paintBoard(); lastKey = "";
    }
  });
  setInterval(function () { if (active() && S.name) refresh(true); }, 30000);
  if (location.hash === "#/predict") show(); else build();
})();
