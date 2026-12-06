/* الأخبار والانتقالات — واجهة فقط. مفيش أي خبر أو صورة أو مصدر متألف هنا.
   البيانات بتيجي من ملفات ثابتة على نفس الدومين حسب العقد المكتوب في:
     docs/news/NEWS-DATA-CONTRACT.md
       news/feed/page-<n>.json   قائمة الأخبار (صفحات مرقّمة، الأحدث الأول)
       news/articles/<id>.json   تفاصيل الخبر
       news/images/<file>        صور محلية على نفس الدومين
   لو الملفات مش موجودة، الواجهة بتقول كده صريح ومابتلفّقش محتوى. */
(function () {
  "use strict";
  var root = document.getElementById("newsRoot");
  if (!root) return;

  var FEED_BASE = "news/feed/page-";
  var ART_BASE = "news/articles/";

  /* نوع الانتقال في العقد إنجليزي (permanent/loan/free/undisclosed). الصفحة عربية، فمفيش قيمة خام تطلع للقارئ. */
  var TRANSFER_TYPES = { permanent: "دائم", loan: "إعارة", free: "مجاني", undisclosed: "غير معلن" };
  function transferTypeLabel(v) {
    var k = String(v == null ? "" : v).trim().toLowerCase();
    return TRANSFER_TYPES[k] || "غير معلن";
  }
  var PAGE_SIZE_FALLBACK = 20;
  var MAX_SEARCH_PAGES = 5;
  var AR = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

  /* ---------- helpers ---------- */
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[+d]; }); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function svgIcon(sym, cls) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "ico " + (cls || ""));
    svg.setAttribute("aria-hidden", "true");
    var use = document.createElementNS(ns, "use");
    use.setAttribute("href", "#" + sym);
    svg.appendChild(use);
    return svg;
  }
  // The source's name is never shown to visitors. Three known sentences are reworded so the
  // Arabic still reads naturally; anything else that names the source loses just the name.
  var SRC_REWORD = [
    [/نقل موقع winwin تقريرًا إعلاميًا/gi, "نُقل تقرير إعلامي"],
    [/في تصريحات نقلها موقع winwin أن/gi, "في تصريحات له أن"],
    [/تناول تحليل منشور على winwin/gi, "تناول تحليل"],
    [/المنشور لدى المصدر/g, "المنشور"],
    // Fallback summary that promises a source link the UI does not show.
    [/عنوان من المصدر؛ التفاصيل الكاملة متاحة عبر رابط الخبر\./g, "متابعة لأحدث مستجدات كرة القدم."]
  ];
  function hideSource(v) {
    for (var i = 0; i < SRC_REWORD.length; i++) v = v.replace(SRC_REWORD[i][0], SRC_REWORD[i][1]);
    return v.replace(/\s*(?:موقع\s+)?winwin\b/gi, "");
  }
  function txt(v, max) {
    if (typeof v !== "string") return "";
    return hideSource(v).replace(/\s+/g, " ").trim().slice(0, max || 300);
  }
  // Fail-closed: an image renders only when its credit carries a known-safe
  // marker — our own editorial graphics or an explicit public-domain / CC0
  // note. Anything else (CC BY, agency, unknown text, missing credit) does
  // not render. Fewer images beats a licensed photo labelled as archive.
  // Photos only. The attribution is carried from the verified photo manifest.
  function validAiImage(im) { return !!(im && im.type === 'ai_illustration' && /^news\/images\/[A-Za-z0-9_-]+-ai-480\.webp$/.test(im.thumb) && /^news\/images\/[A-Za-z0-9_-]+-ai-960\.webp$/.test(im.hero) && im.caption === 'صورة توضيحية مولدة بالذكاء الاصطناعي' && im.credit === 'KORASTINE AI' && !im.original && !im.license); }
  function attributionFree(im) {
    if (validAiImage(im)) return true;
    return !!(im && /^news\/images\/[A-Za-z0-9_-]+-photo-480\.webp$/.test(im.thumb) &&
      /^news\/images\/[A-Za-z0-9_-]+-photo-960\.webp$/.test(im.hero) &&
      /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(im.original || "") &&
      /^https:\/\/creativecommons\.org\/(?:licenses\/(?:by|by-sa)\/[0-9.]+\/|publicdomain\/zero\/1\.0\/)$/.test(im.license || "") &&
      im.credit && /أرشيفية/.test(im.caption || ""));
  }
  function isArchivePhoto(it) { return !validAiImage(it.image) && attributionFree(it.image); }
  // Ignore obsolete editorial-cover overlays. One canonical photo contract.
  function covers() { return Promise.resolve({}); }
  function applyCover(cv, item) { if (!attributionFree(item.image)) item.image = null; }
  function rawName(v, max) {
    return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max || 300) : "";
  }
  function isoTs(v) {
    if (typeof v !== "string" || !v) return 0;
    var t = Date.parse(v);
    return isFinite(t) && t > 0 ? t : 0;
  }
  function fmtDate(ts) {
    try { return new Date(ts).toLocaleDateString("ar-EG", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return ""; }
  }
  function fmtFull(ts) {
    try {
      return new Date(ts).toLocaleString("ar-EG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    } catch (e) { return ""; }
  }
  function fmtRel(ts) {
    var d = Date.now() - ts;
    if (d < 0) return "دلوقتي";
    if (d < 60000) return "دلوقتي";
    if (d < 3600000) return "من " + ar(Math.max(1, Math.round(d / 60000))) + " دقيقة";
    if (d < 86400000) return "من " + ar(Math.max(1, Math.round(d / 3600000))) + " ساعة";
    var days = Math.floor(d / 86400000);
    if (days === 1) return "امبارح";
    if (days < 7) return "من " + ar(days) + " أيام";
    return fmtDate(ts);
  }
  /* صور محلية بس: نفس الدومين، تحت news/images، من غير أي مسار طالع لفوق. */
  function imgPath(v) {
    var s = txt(v, 240);
    if (!/^news\/images\/[A-Za-z0-9._\/-]+$/.test(s) || s.indexOf("..") >= 0) return "";
    return s;
  }
  function safeUrl(v) {
    var s = rawName(v, 500);
    return /^https?:\/\/[^\s"'<>]+$/.test(s) ? s : "";
  }
  /* نفس تطبيع أسماء الفرق اللي بيستخدمه مخزن المفضلة في app.js */
  function fkey(s) {
    return String(s == null ? "" : s)
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
      .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627")
      .replace(/\u0649/g, "\u064A")
      .replace(/\u0629/g, "\u0647")
      .replace(/[|\u060C,.()\-\u2013\u2014]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }
  function teamObj(v) {
    if (!v || typeof v !== "object") return null;
    var name = txt(v.name, 120);
    if (!name) return null;
    return { id: txt(v.id, 64), name: name, en: txt(v.name_en, 120) };
  }
  function compObj(v) {
    if (!v || typeof v !== "object") return null;
    var name = txt(v.name, 120);
    if (!name) return null;
    return { id: txt(v.id, 64), name: name };
  }
  function imageObj(v) {
    if (!v || typeof v !== "object") return null;
    var thumb = imgPath(v.thumb), hero = imgPath(v.hero);
    if (!thumb && !hero) return null;
    return { thumb: thumb || hero, hero: hero || thumb, type: txt(v.type, 32), caption: txt(v.caption, 200), credit: txt(v.credit, 120), original: safeUrl(v.original), license: safeUrl(v.license) };
  }

  /* ---------- validation: أي خبر مش مكتمل بيتشال، مش بيتخمّن ---------- */
  var emptyEditorial = /هذا العنوان منشور|لم نضف نص|التغطية الأصلية من رابط|متابعة لأحدث مستجدات كرة القدم|عنوان من المصدر|التفاصيل الكاملة متاحة عبر رابط/;
  function cleanItem(raw) {
    if (!raw || typeof raw !== "object") return null;
    var id = txt(raw.id, 64);
    if (!/^[A-Za-z0-9_-]{4,64}$/.test(id)) return null;
    var headline = txt(raw.headline, 200);
    if (headline.length < 8 || emptyEditorial.test(headline + " " + (raw.summary || ""))) return null;
    var pub = isoTs(raw.published_at);
    if (!pub) return null;
    if (pub > Date.now() + 3600000) return null;
    var kind = raw.kind === "transfer" ? "transfer" : "news";
    var transfer = null;
    if (kind === "transfer") {
      var t = raw.transfer;
      if (!t || typeof t !== "object") return null;
      var status = t.status === "official" ? "official" : t.status === "rumour" ? "rumour" : "";
      if (!status) return null; /* الرسمي والشائعة لازم يكونوا محددين من المصدر، مش من الواجهة */
      var player = txt(t.player && t.player.name ? t.player.name : t.player, 120);
      if (!player) return null;
      transfer = {
        status: status,
        player: player,
        from: teamObj(t.from_team),
        to: teamObj(t.to_team),
        fee: txt(t.fee_text, 60),
        type: txt(t.type, 24),
        typeLabel: transferTypeLabel(t.type)
      };
    }
    var teams = [];
    if (Array.isArray(raw.teams)) {
      raw.teams.slice(0, 4).forEach(function (t) {
        var o = teamObj(t);
        if (o) teams.push(o);
      });
    }
    var breaking = raw.is_breaking === true;
    if (breaking) {
      var until = isoTs(raw.breaking_until) || pub + 3 * 3600000;
      if (Date.now() > until || Date.now() - pub > 24 * 3600000) breaking = false;
    }
    var source = null;
    if (raw.source && typeof raw.source === "object") {
      var sn = rawName(raw.source.name, 80);
      if (sn) source = { name: sn, url: safeUrl(raw.source.url) };
    }
    return {
      id: id,
      kind: kind,
      headline: headline,
      summary: txt(raw.summary, 300),
      pub: pub,
      upd: isoTs(raw.updated_at),
      breaking: breaking,
      comp: compObj(raw.competition),
      teams: teams,
      image: imageObj(raw.image),
      source: source,
      category: txt(raw.category, 120),
      sources: (Array.isArray(raw.sources) ? raw.sources : []).slice(0, 4).map(function(s) { return { name: txt(s.name, 80), url: safeUrl(s.url) }; }).filter(function(s) { return s.name && s.url.indexOf("https://") === 0; }),
      transfer: transfer
    };
  }

  /* ---------- favourites ---------- */
  function favData() {
    var out = { keys: {}, ids: {}, count: 0 };
    try {
      if (window.KSFAV && window.KSFAV.all) {
        var all = window.KSFAV.all();
        if (Array.isArray(all)) {
          out.count = all.length;
          all.forEach(function (x) {
            if (!x || typeof x !== "object") return;
            if (x.id) out.ids[String(x.id)] = 1;
            if (x.n) out.keys[fkey(x.n)] = 1;
            if (Array.isArray(x.a)) x.a.forEach(function (a) { if (a) out.keys[fkey(a)] = 1; });
          });
        }
      }
      if (window.KSFAV && window.KSFAV.keys && !out.count) out.count = window.KSFAV.keys().length;
    } catch (e) {}
    return out;
  }
  function isFav(item, favs) {
    for (var i = 0; i < item.teams.length; i++) {
      var t = item.teams[i];
      if (t.id && favs.ids[t.id]) return true;
      if (favs.keys[fkey(t.name)]) return true;
      if (t.en && favs.keys[fkey(t.en)]) return true;
    }
    if (item.transfer) {
      var tr = [item.transfer.from, item.transfer.to];
      for (var j = 0; j < tr.length; j++) {
        var t2 = tr[j];
        if (!t2) continue;
        if (t2.id && favs.ids[t2.id]) return true;
        if (favs.keys[fkey(t2.name)]) return true;
      }
    }
    return false;
  }

  /* ---------- state ---------- */
  var S = {
    mode: "news",
    tf: "all",
    q: "",
    comp: "",
    team: "",
    fav: false,
    pages: 0,
    totalPages: 1,
    items: [],
    seen: {},
    gen: 0,
    loading: false,
    err: "",
    dirty: 0,
    scroll: 0,
    articleId: ""
  };
  var R = {};
  var feedPromise = null;

  function fetchJSON(url) {
    var ac = new AbortController();
    var timer = setTimeout(function () { ac.abort(); }, 8000);
    return fetch(url, { cache: "no-store", signal: ac.signal }).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    }).finally(function () { clearTimeout(timer); });
  }

  function loadPage(n) {
    if (S.loading) return Promise.resolve();
    S.loading = true;
    S.err = "";
    paintList();
    paintMore();
    feedPromise = Promise.all([fetchJSON(FEED_BASE + n + ".json"), covers()]).then(function (res) {
      var j = res[0], cv = res[1];
      var raw = j && Array.isArray(j.items) ? j.items : Array.isArray(j) ? j : null;
      if (!raw) throw new Error("shape");
      var dropped = 0;
      raw.forEach(function (r) {
        var item = cleanItem(r);
        if (!item) { dropped++; return; }
        if (S.seen[item.id]) return;
        applyCover(cv, item);
        S.seen[item.id] = 1;
        S.items.push(item);
      });
      if (dropped) {
        S.dirty += dropped;
        try { console.warn("[news] " + dropped + " item(s) dropped: missing required fields per docs/news/NEWS-DATA-CONTRACT.md"); } catch (e) {}
      }
      S.pages = Math.max(S.pages, n);
      if (j && Number.isInteger(j.total_pages) && j.total_pages >= 1) S.totalPages = j.total_pages;
      else if (j && Number.isInteger(j.page_size) && j.page_size > 0 && raw.length >= j.page_size) S.totalPages = Math.max(S.totalPages, n + 1);
      if (j && j.generated_at) S.generatedAt = isoTs(j.generated_at);
      S.items.sort(function (a, b) { return b.pub - a.pub; });
    }).catch(function (e) {
      S.err = n === 1 ? "feed" : "more";
      try { console.warn("[news] feed page " + n + " failed:", e && e.message); } catch (x) {}
    }).then(function () {
      S.loading = false;
      feedPromise = null;
      paint();
    });
    return feedPromise;
  }

  /* البحث بيدوّر في المحمّل؛ لو فيه صفحات تانية بنحمّلها (بحد أقصى) قبل ما نقول مفيش نتايج */
  function searchDepth() {
    if (!S.q) return Promise.resolve();
    var guard = 0;
    function step() {
      if (S.pages >= S.totalPages || S.pages >= MAX_SEARCH_PAGES || guard++ >= MAX_SEARCH_PAGES) return Promise.resolve();
      return loadPage(S.pages + 1).then(step);
    }
    return step();
  }

  /* ---------- filtering ---------- */
  function visible() {
    var favs = S.fav ? favData() : null;
    var q = fkey(S.q);
    return S.items.filter(function (it) {
      if (S.mode === "transfers" && it.kind !== "transfer") return false;
      if (S.mode === "transfers" && S.tf !== "all" && it.transfer && it.transfer.status !== S.tf) return false;
      if (S.comp && (!it.comp || it.comp.id !== S.comp)) return false;
      if (S.team) {
        var hit = it.teams.some(function (t) { return t.id === S.team || fkey(t.name) === S.team; });
        if (!hit && it.transfer) {
          hit = [it.transfer.from, it.transfer.to].some(function (t) { return t && (t.id === S.team || fkey(t.name) === S.team); });
        }
        if (!hit) return false;
      }
      if (favs && !isFav(it, favs)) return false;
      if (q) {
        var hay = fkey([it.headline, it.summary, it.comp ? it.comp.name : ""]
          .concat(it.teams.map(function (t) { return t.name + " " + (t.en || ""); }))
          .concat(it.transfer ? [it.transfer.player, it.transfer.from ? it.transfer.from.name : "", it.transfer.to ? it.transfer.to.name : ""] : [])
          .join(" "));
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  /* ---------- small pieces ---------- */
  function badge(kind, text) {
    return el("span", "nw-badge " + kind, text);
  }
  function badgesFor(it) {
    var box = el("div", "nw-badges");
    if (it.breaking) box.appendChild(badge("brk", "عاجل"));
    if (it.transfer) box.appendChild(badge(it.transfer.status === "official" ? "official" : "rumour", it.transfer.status === "official" ? "رسمي" : "شائعة"));
    return box;
  }
  function thumbFor(it, cls) {
    var box = el("div", cls || "nw-thumb");
    if (it.image && it.image.thumb && attributionFree(it.image)) {
      var img = el("img");
      img.src = it.image.thumb;
      img.alt = it.image.caption || "";
      img.loading = "lazy";
      img.decoding = "async";
      img.width = 480;
      img.height = 270;
      img.addEventListener("error", function () {
        if (img.parentNode) img.parentNode.removeChild(img);
        var arch = box.querySelector(".nw-arch");
        if (arch) arch.parentNode.removeChild(arch);
        box.classList.add("nw-noimg");
        box.appendChild(svgIcon("i-ball", "nw-noimg-i"));
      });
      box.appendChild(img);
      if (validAiImage(it.image)) box.appendChild(el("span", "nw-arch", "صورة توضيحية AI"));
      else if (isArchivePhoto(it)) box.appendChild(el("span", "nw-arch", "صورة أرشيفية"));
    } else {
      box.classList.add("nw-noimg");
      box.appendChild(svgIcon("i-ball", "nw-noimg-i"));
    }
    return box;
  }
  function metaLine(it) {
    var parts = [];
    if (it.comp) parts.push(it.comp.name);
    if (it.teams.length) parts.push(it.teams.map(function (t) { return t.name; }).slice(0, 2).join(" · "));
    return parts.join(" — ");
  }
  function transferLine(it) {
    var t = it.transfer;
    if (!t) return null;
    var row = el("div", "nw-tr");
    var from = t.from ? t.from.name : "غير معلوم";
    var to = t.to ? t.to.name : "غير معلوم";
    row.appendChild(el("span", "nw-tr-team", from));
    row.appendChild(el("span", "nw-tr-arrow", "←"));
    row.appendChild(el("span", "nw-tr-team", to));
    if (t.fee) row.appendChild(el("span", "nw-tr-fee", t.fee));
    return row;
  }

  function card(it) {
    var a = el("a", "nw-card" + (it.breaking ? " is-brk" : ""));
    a.href = "#/news/" + encodeURIComponent(it.id);
    a.appendChild(thumbFor(it));
    var body = el("div", "nw-body");
    body.appendChild(badgesFor(it));
    body.appendChild(el("h3", "nw-hl", it.headline));
    if (it.kind === "transfer") {
      var tl = transferLine(it);
      if (tl) body.appendChild(tl);
    }
    if (it.summary) body.appendChild(el("p", "nw-sum", it.summary));
    var ml = metaLine(it);
    if (ml) body.appendChild(el("div", "nw-tags", ml));
    var foot = el("div", "nw-foot");
    var time = el("time", "nw-time", fmtRel(it.pub));
    try { time.dateTime = new Date(it.pub).toISOString(); } catch (e) {}
    time.title = fmtFull(it.pub);
    foot.appendChild(time);
    body.appendChild(foot);
    a.appendChild(body);
    return a;
  }

  function breakingCard(it) {
    var a = el("a", "nw-bcard");
    a.href = "#/news/" + encodeURIComponent(it.id);
    a.appendChild(thumbFor(it, "nw-bthumb"));
    var body = el("div", "nw-bbody");
    body.appendChild(el("span", "nw-bdot"));
    body.appendChild(el("h3", "nw-bhl", it.headline));
    var foot = el("div", "nw-foot");
    var time = el("time", "nw-time", fmtRel(it.pub));
    time.title = fmtFull(it.pub);
    foot.appendChild(time);
    body.appendChild(foot);
    a.appendChild(body);
    return a;
  }

  /* ---------- shell ---------- */
  function build() {
    root.textContent = "";
    var head = el("div", "nw-head");
    head.appendChild(el("h2", "nw-title", "الأخبار"));
    R.meta = el("div", "nw-meta");
    head.appendChild(R.meta);
    root.appendChild(head);

    var tabs = el("div", "nw-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "نوع المحتوى");
    R.tabs = {};
    [["news", "آخر الأخبار"], ["transfers", "الانتقالات"]].forEach(function (t) {
      var b = el("button", "nw-tab", t[1]);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.addEventListener("click", function () {
        if (S.mode === t[0]) return;
        S.mode = t[0];
        S.team = "";
        paint();
        if (!S.pages) loadPage(1);
      });
      R.tabs[t[0]] = b;
      tabs.appendChild(b);
    });
    root.appendChild(tabs);

    R.search = el("div", "nw-search");
    var inp = el("input", "nw-in");
    inp.type = "search";
    inp.id = "nwSearch";
    inp.autocomplete = "off";
    inp.placeholder = "دوّر على خبر أو فريق أو لاعب";
    inp.setAttribute("aria-label", "بحث في الأخبار");
    inp.value = S.q;
    var clear = el("button", "nw-clear", "✕");
    clear.type = "button";
    clear.setAttribute("aria-label", "مسح البحث");
    clear.hidden = !S.q;
    var deb = null;
    inp.addEventListener("input", function () {
      clear.hidden = !inp.value;
      clearTimeout(deb);
      deb = setTimeout(function () {
        S.q = inp.value;
        paint();
        searchDepth();
      }, 160);
    });
    clear.addEventListener("click", function () {
      inp.value = "";
      S.q = "";
      clear.hidden = true;
      paint();
      inp.focus();
    });
    R.search.appendChild(inp);
    R.search.appendChild(clear);
    root.appendChild(R.search);

    R.filters = el("div", "nw-filters");
    root.appendChild(R.filters);

    R.legend = el("p", "nw-legend");
    root.appendChild(R.legend);

    R.brk = el("div", "nw-brk");
    R.brk.hidden = true;
    root.appendChild(R.brk);

    R.list = el("div", "nw-list");
    root.appendChild(R.list);

    R.more = el("div", "nw-more");
    root.appendChild(R.more);

    R.note = el("p", "nw-note");
    root.appendChild(R.note);

    R.art = el("div", "nw-art");
    R.art.hidden = true;
    root.appendChild(R.art);

    R.feedPane = [head, tabs, R.search, R.filters, R.legend, R.brk, R.list, R.more, R.note];
  }

  function paintTabs() {
    Object.keys(R.tabs).forEach(function (k) {
      var on = S.mode === k;
      R.tabs[k].classList.toggle("on", on);
      R.tabs[k].setAttribute("aria-selected", on ? "true" : "false");
      R.tabs[k].tabIndex = on ? 0 : -1;
    });
  }

  function paintFilters() {
    R.filters.textContent = "";
    var favs = favData();

    /* المفضلة (الأول عشان تفضل ظاهرة على الموبايل) */
    var fb = el("button", "nw-chip nw-fav" + (S.fav ? " on" : ""), "★ المفضلة" + (favs.count ? " (" + ar(favs.count) + ")" : ""));
    fb.type = "button";
    fb.setAttribute("aria-pressed", S.fav ? "true" : "false");
    fb.addEventListener("click", function () { S.fav = !S.fav; paint(); });
    R.filters.appendChild(fb);

    /* انتقالات: رسمي / شائعة */
    if (S.mode === "transfers") {
      [["all", "الكل"], ["official", "رسمي"], ["rumour", "شائعة"]].forEach(function (o) {
        var b = el("button", "nw-chip" + (S.tf === o[0] ? " on" : ""), o[1]);
        b.type = "button";
        b.setAttribute("aria-pressed", S.tf === o[0] ? "true" : "false");
        b.addEventListener("click", function () { S.tf = o[0]; paint(); });
        R.filters.appendChild(b);
      });
    }

    /* البطولة */
    var comps = {}, compList = [];
    S.items.forEach(function (it) {
      if (it.comp && it.comp.id && !comps[it.comp.id]) { comps[it.comp.id] = it.comp.name; compList.push(it.comp.id); }
    });
    if (compList.length > 1) {
      var sc = el("select", "nw-select");
      sc.setAttribute("aria-label", "فلترة بالبطولة");
      var o0 = el("option", null, "كل البطولات");
      o0.value = "";
      sc.appendChild(o0);
      compList.sort(function (a, b) { return comps[a].localeCompare(comps[b], "ar"); }).forEach(function (id) {
        var o = el("option", null, comps[id]);
        o.value = id;
        sc.appendChild(o);
      });
      sc.value = comps[S.comp] ? S.comp : "";
      if (sc.value !== S.comp) S.comp = sc.value;
      sc.addEventListener("change", function () { S.comp = sc.value; paint(); });
      R.filters.appendChild(sc);
    } else {
      S.comp = "";
    }

    /* الفريق */
    var teams = {}, teamList = [];
    function addTeam(t) {
      if (!t || !t.name) return;
      var k = t.id || fkey(t.name);
      if (!teams[k]) { teams[k] = t.name; teamList.push(k); }
    }
    S.items.forEach(function (it) {
      it.teams.forEach(addTeam);
      if (it.transfer) { addTeam(it.transfer.from); addTeam(it.transfer.to); }
    });
    if (teamList.length > 1) {
      var st = el("select", "nw-select");
      st.setAttribute("aria-label", "فلترة بالفريق");
      var t0 = el("option", null, "كل الفرق");
      t0.value = "";
      st.appendChild(t0);
      teamList.sort(function (a, b) { return teams[a].localeCompare(teams[b], "ar"); }).slice(0, 300).forEach(function (k) {
        var o = el("option", null, teams[k]);
        o.value = k;
        st.appendChild(o);
      });
      st.value = teams[S.team] ? S.team : "";
      if (st.value !== S.team) S.team = st.value;
      st.addEventListener("change", function () { S.team = st.value; paint(); });
      R.filters.appendChild(st);
    } else {
      S.team = "";
    }

  }

  function paintMeta() {
    R.meta.textContent = "";
    if (S.generatedAt) R.meta.appendChild(el("span", null, "آخر تحديث " + fmtFull(S.generatedAt)));
    if (S.pages && S.totalPages > 1) R.meta.appendChild(el("span", null, "صفحة " + ar(S.pages) + " من " + ar(S.totalPages)));
  }

  function paintLegend() {
    if (S.mode === "transfers") {
      R.legend.hidden = false;
      R.legend.textContent = "«رسمي» إعلان من النادي أو الرابطة أو اللاعب نفسه · «شائعة» تقارير صحفية لسه مش مؤكدة.";
    } else {
      R.legend.hidden = true;
      R.legend.textContent = "";
    }
  }

  function paintBreaking() {
    var list = visible().filter(function (it) { return it.breaking; });
    R.brk.textContent = "";
    if (!list.length || S.q) { R.brk.hidden = true; return; }
    R.brk.hidden = false;
    var h = el("div", "nw-brk-h");
    h.appendChild(el("span", "nw-dot"));
    h.appendChild(el("span", null, "عاجل"));
    R.brk.appendChild(h);
    var rail = el("div", "nw-brk-rail");
    list.slice(0, 8).forEach(function (it) { rail.appendChild(breakingCard(it)); });
    R.brk.appendChild(rail);
  }

  function skeleton(n) {
    var box = el("div", "nw-skel-wrap");
    for (var i = 0; i < n; i++) {
      var c = el("div", "nw-card nw-skel");
      c.appendChild(el("div", "nw-thumb nw-skel-thumb"));
      var b = el("div", "nw-body");
      b.appendChild(el("div", "nw-skel-line w60"));
      b.appendChild(el("div", "nw-skel-line w90"));
      b.appendChild(el("div", "nw-skel-line w40"));
      c.appendChild(b);
      box.appendChild(c);
    }
    return box;
  }

  function emptyState(title, note, action) {
    var box = el("div", "nw-empty");
    var ic = el("div", "nw-empty-ic");
    ic.appendChild(svgIcon("i-news"));
    box.appendChild(ic);
    box.appendChild(el("p", "nw-empty-t", title));
    if (note) box.appendChild(el("p", "nw-empty-n", note));
    if (action) box.appendChild(action);
    return box;
  }

  function resetButton(label, fn) {
    var b = el("button", "nw-btn", label);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }

  function paintList() {
    R.list.textContent = "";
    R.list.setAttribute("aria-busy", S.loading ? "true" : "false");
    if (S.loading && !S.items.length) {
      R.list.appendChild(skeleton(3));
      R.list.appendChild(el("p", "nw-sr", "بنحمّل الأخبار…"));
      return;
    }
    if (S.err === "feed" && !S.items.length) {
      R.list.appendChild(emptyState(
        "مفيش مصدر أخبار متوصل بالموقع لحد دلوقتي.",
        "الواجهة جاهزة ومستنية فيد الأخبار من فريق البيانات (news/feed/page-1.json).",
        resetButton("جرّب تاني", function () { S.pages = 0; S.totalPages = 1; S.items = []; S.seen = {}; loadPage(1); })
      ));
      return;
    }
    if (!S.items.length) {
      R.list.appendChild(emptyState("مفيش أخبار منشورة دلوقتي.", "أول ما ينزل فيد الأخبار هيتعرض هنا تلقائيًا.", resetButton("تحديث", function () { S.pages = 0; S.totalPages = 1; S.items = []; S.seen = {}; loadPage(1); })));
      return;
    }
    var list = visible();
    if (!list.length) {
      var hasFav = S.fav && !favData().count;
      R.list.appendChild(emptyState(
        hasFav ? "مفيش فرق في المفضلة لسه." : "مفيش نتايج مطابقة للفلتر ده.",
        hasFav ? "ضيف فرقك من زرار «المفضلة» في شاشة المباريات، وبعدها أخبارهم هتظهر هنا." : null,
        resetButton("امسح الفلاتر", function () {
          S.q = ""; S.comp = ""; S.team = ""; S.fav = false; S.tf = "all";
          var inp = R.search.querySelector("input");
          if (inp) inp.value = "";
          var cl = R.search.querySelector(".nw-clear");
          if (cl) cl.hidden = true;
          paint();
        })
      ));
      return;
    }
    list.forEach(function (it) { R.list.appendChild(card(it)); });
  }

  function paintMore() {
    R.more.textContent = "";
    R.note.textContent = "";
    if (S.loading && S.items.length) {
      R.more.appendChild(el("p", "nw-more-t", "بنحمّل أخبار أكتر…"));
      return;
    }
    if (S.err === "more") {
      R.more.appendChild(el("p", "nw-more-t", "مقدرناش نحمّل الصفحة اللي بعدها. جرّب تاني."));
    }
    if (S.pages > 0 && S.pages < S.totalPages) {
      var b = resetButton("حمّل المزيد", function () { loadPage(S.pages + 1); });
      b.className = "nw-btn nw-btn-wide";
      R.more.appendChild(b);
    }
    if (S.q && S.pages < S.totalPages) {
      R.note.textContent = "البحث بيدوّر في " + ar(S.items.length) + " خبر محمّل لحد دلوقتي؛ فيه صفحات لسه مش محمّلة.";
    }
  }

  function paint() {
    paintTabs();
    paintMeta();
    paintFilters();
    paintLegend();
    paintBreaking();
    paintList();
    paintMore();
  }

  /* ---------- article ---------- */
  function artBlocks(body) {
    var frag = document.createDocumentFragment();
    if (!Array.isArray(body)) return frag;
    body.slice(0, 120).forEach(function (b) {
      if (!b || typeof b !== "object") return;
      var type = txt(b.type, 20) || "paragraph";
      if (type === "heading") {
        var h = txt(b.text, 200);
        if (h) frag.appendChild(el("h3", "nw-a-h", h));
      } else if (type === "quote") {
        var q = txt(b.text, 800);
        if (!q) return;
        var quote = el("blockquote", "nw-a-q");
        quote.appendChild(el("p", null, q));
        var at = txt(b.attribution, 120);
        if (at) quote.appendChild(el("cite", null, at));
        frag.appendChild(quote);
      } else if (type === "list") {
        var items = Array.isArray(b.items) ? b.items.slice(0, 30) : [];
        if (!items.length) return;
        var ul = el("ul", "nw-a-ul");
        items.forEach(function (x) { var t = txt(x, 400); if (t) ul.appendChild(el("li", null, t)); });
        if (ul.childNodes.length) frag.appendChild(ul);
      } else {
        var p = txt(b.text, 4000);
        if (p) frag.appendChild(el("p", "nw-a-p", p));
      }
    });
    return frag;
  }

  function paintArticle(state, data, fallback) {
    R.art.textContent = "";
    R.art.hidden = false;
    var back = el("button", "nw-back", "‹ الأخبار");
    back.type = "button";
    back.addEventListener("click", function () { location.hash = "#/news"; });
    R.art.appendChild(back);

    if (state === "loading") {
      R.art.appendChild(skeleton(1));
      R.art.appendChild(el("p", "nw-sr", "بنحمّل الخبر…"));
      return;
    }
    if (state === "error" && !fallback) {
      R.art.appendChild(emptyState("مش قادر أحمّل الخبر ده دلوقتي.", "الخبر مش موجود في news/articles أو الاتصال قطع.", resetButton("جرّب تاني", function () { openArticle(S.articleId); })));
      return;
    }
    var it = data || fallback;
    if (!it) return;

    var wrap = el("article", "nw-a");
    if (it.image && it.image.hero && attributionFree(it.image)) {
      var fig = el("figure", "nw-a-fig");
      var img = el("img", "nw-a-img");
      img.src = it.image.hero;
      img.alt = it.image.caption || "";
      img.decoding = "async";
      fig.appendChild(img);
      var cap = el("figcaption", "nw-photo-credit");
      if (validAiImage(it.image)) { cap.textContent = "صورة توضيحية مولدة بالذكاء الاصطناعي · KORASTINE AI"; } else {
      if (isArchivePhoto(it)) cap.appendChild(document.createTextNode("صورة أرشيفية · "));
      var author = (it.image.credit || "").split(" · ")[0];
      cap.appendChild(document.createTextNode("تصوير: " + author + " · "));
      var original = el("a", null, "الأصل");
      original.href = it.image.original; original.target = "_blank"; original.rel = "noopener noreferrer";
      cap.appendChild(original);
      var license = el("a", null, " · " + (it.image.credit.split(" · ")[1] || "الترخيص"));
      license.href = it.image.license; license.target = "_blank"; license.rel = "noopener noreferrer";
      cap.appendChild(license);
      cap.appendChild(document.createTextNode(" · تعديل المقاس"));
      }
      fig.appendChild(cap);
      wrap.appendChild(fig);
    }
    var h1 = el("h1", "nw-a-hl", it.headline);
    wrap.appendChild(h1);
    if (it.summary || it.subhead) wrap.appendChild(el("p", "nw-a-sub", it.summary || it.subhead));
    wrap.appendChild(badgesFor(it));

    var meta = el("div", "nw-a-meta");
    var time = el("time", null, fmtFull(it.pub));
    try { time.dateTime = new Date(it.pub).toISOString(); } catch (e) {}
    meta.appendChild(time);
    if (it.upd) meta.appendChild(el("span", null, "آخر تحديث " + fmtFull(it.upd)));
    if (it.comp || it.category) meta.appendChild(el("span", null, it.comp ? it.comp.name : it.category));
    wrap.appendChild(meta);

    if (it.teams && it.teams.length) {
      var trow = el("div", "nw-a-teams");
      it.teams.forEach(function (t) { trow.appendChild(el("span", "nw-chip nw-chip-sm", t.name)); });
      wrap.appendChild(trow);
    }
    if (it.transfer) {
      var box = el("div", "nw-a-tr");
      box.appendChild(badgesFor({ breaking: false, transfer: it.transfer }));
      box.appendChild(transferLine(it));
      if (it.transfer.type) box.appendChild(el("span", "nw-tr-type", it.transfer.typeLabel || transferTypeLabel(it.transfer.type)));
      wrap.appendChild(box);
    }

    if (state === "ok") {
      var body = artBlocks(it.body);
      if (body.childNodes.length) wrap.appendChild(body);
      else wrap.appendChild(el("p", "nw-a-p nw-a-warn", "نص الخبر مش متوفر دلوقتي."));
    } else {
      if (it.summary) wrap.appendChild(el("p", "nw-a-p", it.summary));
      wrap.appendChild(el("p", "nw-a-p nw-a-warn", "نص الخبر الكامل مش متاح دلوقتي."));
    }

    if (state === "ok") {
      var refs = [it.source].concat(it.sources || []).filter(function(x) { return x && x.name && /^https:\/\//.test(x.url); });
      if (refs.length) {
        var note = el("div", "nw-a-meta", "المراجع: ");
        var seenRefs = {};
        refs.forEach(function(x) {
          if (seenRefs[x.url]) return; seenRefs[x.url] = true;
          var link = el("a", null, x.name); link.href = x.url; link.target = "_blank"; link.rel = "noopener noreferrer"; note.appendChild(link);
        });
        wrap.appendChild(note);
      }
    }
    R.art.appendChild(wrap);
  }

  function openArticle(id) {
    S.articleId = id;
    var fallback = null;
    for (var i = 0; i < S.items.length; i++) if (S.items[i].id === id) { fallback = S.items[i]; break; }
    R.feedPane.forEach(function (n) { n.hidden = true; });
    if (!R.artTitleSaved) { R.artTitleSaved = document.title; }
    paintArticle("loading");
    var gen = ++S.gen;
    Promise.all([fetchJSON(ART_BASE + encodeURIComponent(id) + ".json"), covers()]).then(function (res) {
      if (gen !== S.gen) return;
      var j = res[0], cv = res[1];
      var raw = Object.assign({}, j || {});
      if (raw.id !== id || !Array.isArray(raw.body) || raw.body.filter(function(b) { return b && b.type === "paragraph" && typeof b.text === "string"; }).length < 2 || emptyEditorial.test(raw.body.map(function(b) { return b && b.text || ""; }).join(" "))) throw new Error("editorial quality");
      raw.id = id;
      if (!raw.published_at && fallback) raw.published_at = new Date(fallback.pub).toISOString();
      if (!raw.headline && fallback) raw.headline = fallback.headline;
      if (!raw.kind && fallback) raw.kind = fallback.kind;
      if (!raw.teams && fallback && fallback.teams) {
        raw.teams = fallback.teams.map(function (t) { return { id: t.id, name: t.name, name_en: t.en }; });
      }
      if (!raw.competition && fallback && fallback.comp) raw.competition = { id: fallback.comp.id, name: fallback.comp.name };
      // Never restore a deliberately removed photograph from an older feed response.
      if (!raw.source && fallback && fallback.source) raw.source = { name: fallback.source.name, url: fallback.source.url };
      if (!raw.transfer && fallback && fallback.transfer) {
        raw.transfer = {
          status: fallback.transfer.status,
          player: { name: fallback.transfer.player },
          from_team: fallback.transfer.from,
          to_team: fallback.transfer.to,
          fee_text: fallback.transfer.fee,
          type: fallback.transfer.type
        };
      }
      var base = cleanItem(raw);
      if (!base) throw new Error("shape");
      applyCover(cv, base);
      base.subhead = txt(j && j.subhead, 240);
      base.body = j && j.body;
      paintArticle("ok", base, fallback);
      try { document.title = base.headline + " | كورهسطين"; } catch (e) {}
    }).catch(function () {
      if (gen !== S.gen) return;
      paintArticle(fallback ? "partial" : "error", null, fallback);
    });
  }

  function showFeed() {
    S.gen++;
    R.art.hidden = true;
    R.art.textContent = "";
    R.feedPane.forEach(function (n) { n.hidden = false; });
    if (R.artTitleSaved) { try { document.title = R.artTitleSaved; } catch (e) {} }
    paint();
    if (!S.pages) loadPage(1);
    var y = S.scroll;
    S.scroll = 0;
    setTimeout(function () { if (y) window.scrollTo(0, y); }, 0);
  }

  function route() {
    var h = location.hash || "";
    if (h.indexOf("#/news/") === 0) {
      var id = h.slice(7);
      try { id = decodeURIComponent(id); } catch (e) {}
      if (/^[A-Za-z0-9_-]{4,64}$/.test(id)) {
        if (!S.articleId) S.scroll = window.scrollY || 0;
        openArticle(id);
        return;
      }
    }
    if (h === "#/news" || h === "#/news/") {
      S.articleId = "";
      showFeed();
      return;
    }
    if (S.articleId) {
      S.articleId = "";
      S.gen++;
      R.art.hidden = true;
      R.art.textContent = "";
      R.feedPane.forEach(function (n) { n.hidden = false; });
      if (R.artTitleSaved) { try { document.title = R.artTitleSaved; } catch (e) {} }
    }
  }

  function boot() {
    build();
    paint();
    route();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.addEventListener("hashchange", function () { if (location.hash.indexOf("#/news") === 0 || S.articleId) route(); });
  window.addEventListener("ks-account-favorites", function () { if (!R.art.hidden) return; paintFilters(); if (S.fav) paintList(); });
})();
