/* التوقعات: التوقع الجديد بيتم من حساب مسجّل (XP وترتيب المتصدرين على السيرفر). التوقعات القديمة المحفوظة على الجهاز (localStorage) بتفضل موجودة ومعروضة للقراءة بس، ومبتتمسحش ومبتتحسبش في نقاط الحساب. */
(function () {
  var L = window.KS_LIVE;
  var root = document.getElementById("predictRoot");
  if (!L || !root) return;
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
  function signedIn(){try{var s=JSON.parse(sessionStorage.getItem("ks_account_session_v1")||"null");return !!(s&&s.token&&!s.recovery&&s.expires>Date.now()+15000)}catch(e){return false}}
  var mode = signedIn() ? "account" : "guest";
  var gateBox = null, legacyBox = null, legacyDay = {};

  function pickText(p, m) {
    var o = p.h != null ? sign(p.h, p.a) : p.o;
    var s = o === "1" ? "فوز " + m.home : o === "2" ? "فوز " + m.away : "تعادل";
    if (p.h != null) s += " (" + ar(p.h) + " - " + ar(p.a) + ")";
    return s;
  }

  function buildGate() {
    gateBox.textContent = "";
    var box = el("div", "pd-join pd-gate");
    box.appendChild(el("h3", null, "سجّل دخولك عشان تتوقع"));
    box.appendChild(el("p", null, "التوقعات دلوقتي بتتحفظ في حسابك على السيرفر. كل توقع صح بيزوّد الـ XP بتاعك، وبتظهر في ترتيب المتصدرين مع باقي اللاعبين."));
    var list = el("ul", "pd-gate-list");
    ["نقطة للنتيجة الصح و٣ نقط للنتيجة بالظبط", "التوقع بيتقفل مع صافرة البداية", "النقط بتتحسب بعد ما نتيجة الماتش تتأكد"].forEach(function (t) { list.appendChild(el("li", null, t)); });
    box.appendChild(list);
    var go = el("a", "pd-btn pd-cta", "تسجيل الدخول أو إنشاء حساب");
    go.href = "./login/?next=predict";
    box.appendChild(go);
    box.appendChild(el("p", "pd-note", "ترتيب المتصدرين بيظهر بعد تسجيل الدخول."));
    gateBox.appendChild(box);
  }

  function paintProfile() { paintLegacy(); }
  function paintBoard() {}

  function paintLegacy() {
    if (!legacyBox) return;
    var keys = Object.keys(S.preds);
    var open = legacyBox.firstChild && legacyBox.firstChild.open;
    legacyBox.textContent = "";
    if (!keys.length) { legacyBox.hidden = true; return; }
    legacyBox.hidden = false;
    var t = stats();
    var det = el("details", "pd-legacy");
    if (open || mode === "guest") det.open = true;
    det.appendChild(el("summary", null, "توقعاتك القديمة على الجهاز (" + ar(t.n) + ")"));
    det.appendChild(el("p", "pd-note", "دي توقعات اتسجلت قبل نظام الحسابات" + (S.name ? " باسم «" + S.name + "»" : "") + ". هي محفوظة على الجهاز ده كما هي ومتمسحتش، لكنها للعرض بس ومش بتتحسب في الـ XP ولا في ترتيب المتصدرين. النقط القديمة: " + ar(t.pts) + " (من " + ar(t.done) + " توقع اتحسب)."));
    var rows = keys.map(function (k) { return S.preds[k]; }).sort(function (a, b) { return (b.date || 0) - (a.date || 0); });
    var list = el("div", "pd-legacy-list");
    rows.forEach(function (p) {
      var row = el("div", "pd-legacy-row");
      var top = el("div", "pd-legacy-top");
      top.appendChild(el("span", "pd-legacy-match", p.home + " × " + p.away));
      if (p.date) top.appendChild(el("span", "pd-muted", new Date(p.date).toLocaleDateString("ar-EG", { day: "numeric", month: "short" })));
      row.appendChild(top);
      var foot = el("div", "pd-legacy-foot");
      foot.appendChild(el("span", null, "توقعك: " + pickText(p, { home: p.home, away: p.away })));
      if (p.res) foot.appendChild(el("b", "pd-res " + (p.res.exact ? "x" : p.res.ok ? "ok" : "no"), p.res.pts ? "+" + ar(p.res.pts) + (p.res.exact ? " بالظبط" : " نتيجة صح") : "غلط"));
      else foot.appendChild(el("span", "pd-muted", "في انتظار النتيجة"));
      row.appendChild(foot);
      list.appendChild(row);
    });
    det.appendChild(list);
    legacyBox.appendChild(det);
  }

  function active() { return location.hash === "#/predict" && !document.hidden; }
  function showLegacy() { S = readState(); paintLegacy(); settleOld(); }

  function mountShell() {
    // The account module owns #predictRoot; the legacy list lives in its own box below it.
    legacyBox = el("div", "pd-legacy-box"); legacyBox.hidden = true;
    root.parentNode.insertBefore(legacyBox, root.nextSibling);
    if (mode === "guest") { gateBox = root; buildGate(); }
    window.addEventListener("storage", function (e) {
      if (e.key === null || e.key === KEY || e.key === NAME || (e.key && e.key.indexOf(RECORD) === 0)) { S = readState(); paintLegacy(); }
    });
    if (location.hash === "#/predict") showLegacy(); else { S = readState(); paintLegacy(); }
    window.addEventListener("hashchange", function () { if (location.hash === "#/predict") showLegacy(); });
  }
  mountShell();

  if (mode === "account") {
    var modulePromise = null;
    function openAccount() {
      if (location.hash !== "#/predict") return;
      root.textContent = "بنحمّل توقعات حسابك…";
      if (!modulePromise) modulePromise = import("./login/prediction-ui.js");
      modulePromise.then(function (m) { if (location.hash === "#/predict") m.mount(root); }).catch(function () { root.textContent = "تعذر تحميل نظام التوقعات. حدّث الصفحة."; });
    }
    window.addEventListener("hashchange", function () {
      if (location.hash === "#/predict") openAccount();
      else if (modulePromise) modulePromise.then(function (m) { m.unmount(); }).catch(function () {});
    });
    window.addEventListener("pageshow", function (e) { if (e.persisted) { if (!signedIn()) location.reload(); else openAccount(); } });
    openAccount();
  } else {
    window.addEventListener("pageshow", function (e) { if (e.persisted && signedIn()) location.reload(); });
  }
})();
