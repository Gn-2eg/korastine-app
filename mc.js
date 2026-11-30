/* مركز المباراة: بيتفتح من صفحة الأهداف. كل البيانات حقيقية من ESPN summary؛ اللي مش موجود بيظهر "غير متاح" ومفيش أرقام مخترعة. */
var KSMC = (function () {
  var SVG = "http://www.w3.org/2000/svg";
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[+d]; }); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function sv(tag, attrs, text) { var e = document.createElementNS(SVG, tag); for (var k in attrs) e.setAttribute(k, String(attrs[k])); if (text !== undefined) e.textContent = text; return e; }
  function icon(id, cls) { var s = sv("svg", { "class": "mc-icon" + (cls ? " " + cls : ""), "aria-hidden": "true" }); var u = sv("use", {}); u.setAttributeNS("http://www.w3.org/1999/xlink", "href", "#mc-i-" + id); u.setAttribute("href", "#mc-i-" + id); s.appendChild(u); return s; }
  var SPRITE = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    '<symbol id="mc-i-play" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/></symbol>' +
    '<symbol id="mc-i-shirt" viewBox="0 0 24 24"><path d="M8 3L3 6l2.5 4L8 9v11h8V9l2.5 1L21 6l-5-3c-.8 1.7-2.2 2.5-4 2.5S8.8 4.7 8 3z"/></symbol>' +
    '<symbol id="mc-i-events" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m4 13 5-4 4 6 4-4 3 2"/></symbol>' +
    '<symbol id="mc-i-stats" viewBox="0 0 24 24"><path d="M5 19V9m7 10V4m7 15V7" stroke-width="4"/></symbol>' +
    '<symbol id="mc-i-star" viewBox="0 0 24 24"><path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z"/></symbol>' +
    '<symbol id="mc-i-h2h" viewBox="0 0 24 24"><path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/></symbol>' +
    '<symbol id="mc-i-check" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></symbol>' +
    '<symbol id="mc-i-arrow" viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></symbol>' +
    '</defs></svg>';

  /* ===== جلب الداتا: طلب واحد لكل ماتش، مع كاش ومنع التكرار ===== */
  var cache = Object.create(null);
  function pruneSummaryCache() {
    var now=Date.now(), keys=Object.keys(cache).filter(function(k){return !cache[k].p;});
    keys.forEach(function(k){if(now-cache[k].at>=300000)delete cache[k];});
    keys=Object.keys(cache).filter(function(k){return !cache[k].p;}).sort(function(a,b){return cache[a].at-cache[b].at;});
    while(keys.length>60)delete cache[keys.shift()];
  }
  function summaryUrl(m) { return "https://site.api.espn.com/apis/site/v2/sports/soccer/" + encodeURIComponent(m.comp) + "/summary?event=" + encodeURIComponent(m.eid); }
  function ratingTeamKey(comp,value){var s=String(value||"").trim();if(window.KS_LIVE&&window.KS_LIVE.teamIn)s=window.KS_LIVE.teamIn(comp,s)||s;return String(s).normalize("NFKC").toLowerCase().replace(/\s+/g," ").trim();}
  function chooseMatchRatings(rows,m){
    if(m.status!=="ft"||!Number.isFinite(m.date)||!Number.isInteger(m.hs)||!Number.isInteger(m.as))return null;
    var h=ratingTeamKey(m.comp,m.homeRaw||m.home),a=ratingTeamKey(m.comp,m.awayRaw||m.away);if(!h||!a||h===a)return null;
    var hits=rows.filter(function(r){return r&&(r.competition===m.comp||m.comp==="uefa.nations"&&/^uefa\.nations\.[abcd]$/.test(r.competition))&&Number.isFinite(r.date)&&Math.abs(r.date-m.date)<=300000&&r.hs===m.hs&&r.as===m.as&&ratingTeamKey(m.comp,r.home)===h&&ratingTeamKey(m.comp,r.away)===a&&Array.isArray(r.homePlayers)&&Array.isArray(r.awayPlayers)});
    return hits.length===1?hits[0]:null;
  }
  function fetchMatchRatings(m){
    if(m.status!=="ft"||!/^([a-z0-9]+\.)*[a-z0-9]+$/.test(m.comp))return Promise.resolve(null);
    var comps=m.comp==="uefa.nations"?["uefa.nations.a","uefa.nations.b","uefa.nations.c","uefa.nations.d"]:[m.comp];
    return Promise.all(comps.map(function(comp){var ctl=new AbortController(),timer=setTimeout(function(){ctl.abort()},5000);return fetch("provider-data/matches."+comp+".json",{cache:"no-store",signal:ctl.signal}).then(function(r){if(!r.ok)throw Error("unavailable");return r.json()}).then(function(d){return d.source==="FotMob"&&d.competition===comp&&Array.isArray(d.matches)?d.matches:[]}).catch(function(){return []}).finally(function(){clearTimeout(timer)})})).then(function(rows){return chooseMatchRatings([].concat.apply([],rows),m)});
  }
  function momentumKey(s){return String(s||"").normalize("NFKC").toLowerCase().replace(/\s+/g," ").trim();}
  function momentumNative(d,m){
    if(!d||d.version!==1||d.competition!==m.comp||!Array.isArray(d.matches))return null;
    var h=h2hTeamKey(m.comp,m.homeRaw||m.home),a=h2hTeamKey(m.comp,m.awayRaw||m.away),hits=d.matches.filter(function(r){
      if(!r||!Number.isFinite(r.date)||Math.abs(r.date-m.date)>300000||!Array.isArray(r.points)||!Number.isFinite(r.at))return false;
      if(m.fotmobId&&String(m.fotmobId)!==String(r.id))return false;
      if(m.providerHomeId&&String(m.providerHomeId)!==String(r.homeId)||m.providerAwayId&&String(m.providerAwayId)!==String(r.awayId))return false;
      return h2hTeamKey(m.comp,r.home)===h&&h2hTeamKey(m.comp,r.away)===a&&h!==a;
    });
    if(hits.length!==1)return null;var r=hits[0],seen=new Set(),points=[];
    if(r.points.length>250||!["live","ft"].includes(r.status)||m.status==="ft"&&r.status!=="ft")return null;
    for(var p of r.points){if(!Array.isArray(p)||p.length!==2||!Number.isFinite(p[0])||p[0]<0||p[0]>130||!Number.isFinite(p[1])||Math.abs(p[1])>100||seen.has(p[0]))return null;seen.add(p[0]);points.push(p)}
    points.sort(function(x,y){return x[0]-y[0]});if(points.length<3)return null;
    return {kind:"native",points:points,status:r.status,at:r.at,end:Math.max(90,Math.ceil(points[points.length-1][0]))};
  }
  function momentumEvents(d,m){
    if(!d||!summaryMatches(d,m)||!Array.isArray(d.commentary)||!d.commentary.length)return null;
    var c=d.header.competitions[0],cs=c.competitors,h=cs.find(function(x){return x.homeAway==="home"}),a=cs.find(function(x){return x.homeAway==="away"}),hi=idOf(h.team.id),ai=idOf(a.team.id),types={"shot-on-target":1,"shot-off-target":1,"shot-blocked":1,"goal":1,"corner-awarded":1,"penalty-missed":1,"penalty-saved":1};
    function team(p){var t=p.team||{},id=idOf(t.id);if(id)return id===hi?"home":id===ai?"away":null;var n=momentumKey(t.displayName);if(!n)return null;var hs=[h.team.displayName,h.team.shortDisplayName,h.team.name].map(momentumKey),as=[a.team.displayName,a.team.shortDisplayName,a.team.name].map(momentumKey),hm=hs.includes(n),am=as.includes(n);return hm!==am?(hm?"home":"away"):null}
    var events=[],seen=new Map(),bad=new Set(),observed=new Set(),max=0;
    d.commentary.forEach(function(row){var p=row&&row.play;if(!p||!p.type||p.shootout===true)return;var period=Number(p.period&&p.period.number),raw=String(p.clock&&p.clock.displayValue||""),mt=/^(\d{1,3})\s*['′]?\s*(?:\+\s*\d{1,2}\s*['′]?)?$/.exec(raw.trim()),minute=mt?Number(mt[1]):null;
      if(!Number.isInteger(period)||period<1||period>4||minute==null||minute>120)return;
      var lo=[0,0,45,90,105][period],high=[0,45,90,105,120][period];if(minute<lo||minute>high)return;
      var pos=Math.min(high-0.001,Math.max(lo,minute-0.001)),bin=Math.floor(pos/5)*5;max=Math.max(max,minute);observed.add(bin);
      if(!Object.prototype.hasOwnProperty.call(types,p.type.type))return;
      var side=team(p),id=idOf(p.id);if(!side||!id)return;
      var key=[side,bin,p.type.type].join("|");if(seen.has(id)){if(seen.get(id)!==key)bad.add(id);return}seen.set(id,key);events.push({id:id,side:side,bin:bin});
    });
    events=events.filter(function(e){return !bad.has(e.id)});if(!events.length)return null;
    var bins=Array.from(observed).sort(function(x,y){return x-y}).map(function(start){var h=0,a=0;events.forEach(function(e){if(e.bin===start){if(e.side==="home")h++;else a++}});return [start,h,a]});
    var complete=c.status&&c.status.type&&c.status.type.completed===true;
    return {kind:"events",bins:bins,at:Date.now(),status:complete?"ft":"live",end:Math.max(90,Math.ceil(max/15)*15),count:events.length};
  }
  function getNativeMomentum(m){
    if(!/^[a-z0-9.]+$/.test(m.comp))return Promise.resolve(null);
    var ctl=new AbortController(),timer=setTimeout(function(){ctl.abort()},5000);
    return fetch("provider-data/momentum."+m.comp+".json",{cache:"no-store",signal:ctl.signal}).then(function(r){if(!r.ok)return null;return r.json()}).then(function(d){return momentumNative(d,m)}).catch(function(){return null}).finally(function(){clearTimeout(timer)});
  }

  function getSummary(m, force) {
    if (!m.eid) return Promise.resolve({ none: true });
    var k = m.comp + ":" + m.eid, c = cache[k];
    if(c&&c.p)return c.p;
    if(c&&!force&&Date.now()-c.at<300000)return Promise.resolve(c.v);
    pruneSummaryCache();
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var tm = setTimeout(function () { if (ctl) ctl.abort(); }, 12000);
    var p = fetch(summaryUrl(m), ctl ? { signal: ctl.signal } : {}).then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); }).then(function (j) {
      if(!summaryMatches(j,m))throw new Error("Invalid or mismatched match summary");
      var v = { data: j }; cache[k] = { at: Date.now(), v: v }; pruneSummaryCache(); return v;
    }).catch(function (e) { delete cache[k]; throw e; }).finally(function(){clearTimeout(tm);});
    cache[k] = { p: p, at: Date.now() };
    return p;
  }

  /* ===== تحويل البيانات ===== */
  function num(x) { if(typeof x!=="number"&&typeof x!=="string")return null; if(typeof x==="string"&&!/^\d+(?:\.\d+)?%?$/.test(x.trim()))return null; var n=Number(String(x).trim().replace(/%$/,""));return Number.isFinite(n)&&n>=0?n:null; }
  function idOf(x){return x==null?"":String(x);}
  function summaryMatches(d,m){
    if(!d||typeof d!=="object"||Array.isArray(d))return false;
    var h=d.header,c=h&&Array.isArray(h.competitions)&&h.competitions[0],cs=c&&c.competitors;
    if(!Array.isArray(cs)||cs.length!==2)return false;
    var home=cs.find(function(x){return x&&x.homeAway==="home";}),away=cs.find(function(x){return x&&x.homeAway==="away";});
    var hi=idOf(home&&home.team&&home.team.id),ai=idOf(away&&away.team&&away.team.id);
    if(!hi||!ai||hi===ai)return false;
    if(m.homeId&&hi!==idOf(m.homeId)||m.awayId&&ai!==idOf(m.awayId))return false;
    var event=idOf(h.id||c.id);
    return event?event===idOf(m.eid):!!(m.homeId&&m.awayId);
  }
  function sides(d) {
    var comp = d.header && d.header.competitions && d.header.competitions[0], out = { home: null, away: null };
    ((comp && comp.competitors) || []).forEach(function (c) { out[c.homeAway] = { id: c.team && c.team.id, score: num(c.score) }; });
    return out;
  }
  function eventTime(e) { var raw = String(e.clock && e.clock.displayValue || ""); var nums = raw.match(/\d+/g) || []; var minute = (+nums[0] || 0) + (/\+/.test(raw) ? (+nums[1] || 0) : 0); var type = String(e.type && e.type.text || "").toLowerCase(); if (type === "halftime") return 19999; var period = Number(e.period && e.period.number || e.period); if (!Number.isInteger(period) || period < 1) period = (+nums[0] || 0) <= 45 ? 1 : (+nums[0] || 0) <= 90 || (minute < 105 && !/\+/.test(raw)) ? 2 : (+nums[0] || 0) <= 105 ? 3 : 4; return period * 10000 + minute; }
  function parseEvents(d, m) {
    var ks = d.keyEvents || [], sd = sides(d), rows = [], h = 0, a = 0, ok = true, hasGoal = false;
    ks.map(function(e,i){return {e:e,i:i,t:eventTime(e)};}).sort(function(a,b){return a.t-b.t||b.i-a.i;}).forEach(function (item) { var e=item.e;
      var t = ((e.type && e.type.text) || "").toLowerCase(), team = e.team && e.team.id, side = team && sd.home && team === sd.home.id ? "home" : team && sd.away && team === sd.away.id ? "away" : null;
      var pn = (e.participants || []).map(function (p) { return p.athlete && (p.athlete.displayName || p.athlete.shortName); }).filter(Boolean);
      var min = (e.clock && e.clock.displayValue) || "";
      if (t === "halftime") { rows.push({ k: "ht", h: h, a: a }); return; }
      var kind = null, label = "", sub = "";
      if (e.scoringPlay || /^goal|own goal|penalty - scored/.test(t)) {
        kind = "goal"; hasGoal = true;
        if (!side) ok = false; else if (side === "home") h++; else a++;
        label = (/own goal/.test(t) ? "⚽ (عكسي) " : /penalty/.test(t) ? "⚽ (ركلة جزاء) " : "⚽ ") + (pn[0] || "هدف");
      } else if (/yellow card/.test(t)) { kind = "card"; label = "🟨 " + (pn[0] || "بطاقة صفراء"); }
      else if (/red card/.test(t)) { kind = "card"; label = "🟥 " + (pn[0] || "بطاقة حمراء"); }
      else if (/penalty - (missed|saved)/.test(t)) { kind = "pen"; label = "❌ ركلة جزاء ضائعة" + (pn[0] ? " · " + pn[0] : ""); }
      else if (t === "substitution") { kind = "sub"; label = "🔄 " + (pn[0] || "تبديل"); sub = pn[1] ? "بدل " + pn[1] : ""; }
      if (!kind) return;
      rows.push({ k: kind, side: side, min: min, label: label, sub: sub, h: h, a: a });
    });
    var fh = sd.home && sd.home.score, fa = sd.away && sd.away.score;
    var tally = ok && fh != null && fa != null && h === fh && a === fa;
    return { rows: rows, tally: tally, hs: fh != null ? fh : m.hs, as: fa != null ? fa : m.as };
  }
  var STATS = [["totalShots", "التسديدات"], ["shotsOnTarget", "التسديدات على المرمى"], ["wonCorners", "الركنيات"], ["foulsCommitted", "الأخطاء"], ["yellowCards", "البطاقات الصفراء"], ["redCards", "البطاقات الحمراء"], ["offsides", "التسلل"], ["saves", "تصديات الحارس"], ["totalPasses", "التمريرات"], ["accuratePasses", "التمريرات الصحيحة"], ["interceptions", "الاعتراضات"], ["totalTackles", "التدخلات"]];
  function teamSide(t,sd){
    if(!t)return null;
    var id=idOf(t.team&&t.team.id),h=idOf(sd.home&&sd.home.id),a=idOf(sd.away&&sd.away.id);
    var side=id&&id===h?"home":id&&id===a?"away":null;
    if(id&&!side)return null;
    if(side&&t.homeAway&&t.homeAway!==side)return null;
    return side||(!id&&(t.homeAway==="home"||t.homeAway==="away")?t.homeAway:null);
  }
  function statMap(stats){var map=Object.create(null);if(Array.isArray(stats))stats.forEach(function(s){if(s&&typeof s.name==="string"){var n=num(s.displayValue==null?s.value:s.displayValue);if(n!=null)map[s.name]=n;}});return map;}
  function parseStats(d) {
    var ts=d.boxscore&&d.boxscore.teams;if(!Array.isArray(ts)||ts.length!==2)return null;
    var sd=sides(d),hm=null,am=null,duplicate=false;
    ts.forEach(function(t){var side=teamSide(t,sd);if(side==="home"){if(hm)duplicate=true;hm=statMap(t.statistics);}else if(side==="away"){if(am)duplicate=true;am=statMap(t.statistics);}});
    if(duplicate||!hm||!am)return null;
    var rows=[];STATS.forEach(function(s){var a=hm[s[0]],b=am[s[0]];if(Number.isInteger(a)&&Number.isInteger(b))rows.push({n:s[1],a:a,b:b});});
    var ph=hm.possessionPct,pa=am.possessionPct;
    var pos=ph!=null&&pa!=null&&ph<=100&&pa<=100&&Math.abs(ph+pa-100)<=1?{h:ph,a:pa}:null;
    return rows.length||pos?{rows:rows,pos:pos}:null;
  }
  var PLAYER_STATS=[["minutesPlayed","الدقائق"],["totalGoals","الأهداف"],["goalAssists","الأهداف المصنوعة"],["totalShots","التسديدات"],["shotsOnTarget","على المرمى"],["totalPasses","التمريرات"],["accuratePasses","التمريرات الصحيحة"],["totalTackles","التدخلات"],["interceptions","الاعتراضات"],["saves","التصديات"],["yellowCards","إنذارات"],["redCards","طرد"]];
  function parsePlayers(d,side){
    var sd=sides(d),rs=Array.isArray(d.rosters)?d.rosters:[],matches=rs.filter(function(r){return teamSide(r,sd)===side;});
    if(matches.length!==1||!Array.isArray(matches[0].roster))return [];
    var seen=Object.create(null);
    return matches[0].roster.reduce(function(out,p){
      if(!p||!p.athlete)return out;var a=p.athlete,id=idOf(a.id),name=a.displayName||a.shortName||a.lastName;
      if(!id||!name||seen[id])return out;seen[id]=true;
      var stats=statMap(p.stats),rows=PLAYER_STATS.filter(function(s){return Number.isInteger(stats[s[0]]);}).map(function(s){return {label:s[1],value:stats[s[0]]};});
      out.push({id:id,name:String(name),no:p.jersey==null?"":String(p.jersey),position:p.position&&p.position.abbreviation||"",starter:p.starter===true,rows:rows});return out;
    },[]);
  }
  function playerDetails(holder,d,side){
    var players=parsePlayers(d,side);if(!players.length)return;
    var section=el("section","mc-player-center");
    section.appendChild(el("h3",null,"إحصائيات اللاعبين"));
    section.appendChild(el("p","mc-note","اضغط على اسم اللاعب لعرض الأرقام المتاحة من المصدر. عدم توفر الرقم لا يعني صفرًا."));
    players.forEach(function(p){
      var item=el("details","mc-player-detail"),head=el("summary","mc-player-summary");
      head.appendChild(el("span","mc-player-no",p.no||"—"));head.appendChild(el("strong",null,p.name));head.appendChild(el("span","mc-caption",p.starter?"أساسي":"ضمن القائمة"));item.appendChild(head);
      if(p.position)item.appendChild(el("p","mc-caption","المركز: "+p.position));
      if(p.rows.length){var grid=el("div","mc-player-stats");p.rows.forEach(function(r){var cell=el("div");cell.appendChild(el("strong",null,r.value));cell.appendChild(el("span",null,r.label));grid.appendChild(cell);});item.appendChild(grid);}
      else item.appendChild(el("p","mc-note","لا توجد إحصائيات فردية متاحة لهذا اللاعب."));
      section.appendChild(item);
    });holder.appendChild(section);
  }
  function vRank(ab) { ab = String(ab || "").toUpperCase(); if (/^(CD|SW|LB|RB|LCB|RCB|CB)/.test(ab)) return 1; if (/WB/.test(ab)) return 1.5; if (/^DM/.test(ab)) return 2; if (/^AM/.test(ab)) return 4; if (/^(LW|RW)/.test(ab)) return 4.5; if (/^(F|CF|SS|ST|LF|RF)/.test(ab)) return 5; return 3; }
  function lRank(ab) { ab = String(ab || "").toUpperCase(); if (/^(LB|LWB|LM|LW|LF)/.test(ab)) return -1; if (/^(RB|RWB|RM|RW|RF)/.test(ab)) return 3; if (/-L$/.test(ab)) return 0; if (/-R$/.test(ab)) return 2; return 1; }
  function parseLineup(d, side) {
    var rs = d.rosters || [], sd = sides(d), id = sd[side] && sd[side].id, r = null;
    rs = Array.isArray(rs) ? rs : []; var matched=rs.filter(function(x){return teamSide(x,sd)===side;}); if(matched.length===1)r=matched[0];
    if (!r) return null;
    var st = (Array.isArray(r.roster)?r.roster:[]).filter(function (p) { return p&&p.starter; });
    if (st.length !== 11) return { formation: r.formation || "", players: null, count: st.length };
    var info = st.map(function (p) {
      var s = statMap(p.stats);
      var a = p.athlete || {}, ab = p.position && p.position.abbreviation;
      return { no: p.jersey || "", name: a.lastName || a.shortName || a.displayName || "", ab: ab, fp: num(p.formationPlace) || 99, g: s.totalGoals || 0, as: s.goalAssists || 0, y: s.yellowCards || 0, rd: s.redCards || 0, gk: /^G/i.test(ab || "") };
    });
    var gk = info.filter(function (p) { return p.gk; }), field = info.filter(function (p) { return !p.gk; });
    var rows = String(r.formation || "").split("-").map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x > 0; });
    var sum = rows.reduce(function (a, b) { return a + b; }, 0);
    if (gk.length !== 1 || sum !== 10 || field.length !== 10) return { formation: r.formation || "", players: null, count: 11, list: info };
    field.sort(function (a, b) { return vRank(a.ab) - vRank(b.ab) || a.fp - b.fp; });
    var out = [{ p: gk[0], x: 160, y: 270, per: 1 }], idx = 0;
    rows.forEach(function (n, ri) {
      var line = field.slice(idx, idx + n).sort(function (a, b) { return lRank(a.ab) - lRank(b.ab) || a.fp - b.fp; });
      idx += n;
      var y = rows.length === 1 ? 140 : 215 - ri * (150 / (rows.length - 1));
      line.forEach(function (p, i) { var x = n === 1 ? 160 : n === 2 ? 100 + i * 120 : n === 3 ? 60 + i * 100 : 47 + i * (226 / (n - 1)); out.push({ p: p, x: x, y: y, per: n }); });
    });
    return { formation: r.formation, players: out };
  }

  /* ===== كارت القايمة: نفس هيرو مركز المباراة + تابات؛ التفاصيل بتتحمّل لما الكارت يظهر/يتفتح بس ===== */
  function hx2(s) { return /^[0-9a-f]{6}$/i.test(s || "") ? [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)] : null; }
  function lum2(c) { return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; }
  function pick2(t) { var a = hx2(t && t.color), b = hx2(t && t.alternateColor), L; if (a && (L = lum2(a)) > 0.07 && L < 0.85) return a; if (b && (L = lum2(b)) > 0.07 && L < 0.85) return b; return null; }
  function mix2(c, k) { var bg = [17, 30, 40]; return "rgb(" + c.map(function (v, i) { return Math.round(v * k + bg[i] * (1 - k)); }).join(",") + ")"; }
  function tintHero(hero, d) {
    var cs = (d && d.header && d.header.competitions && d.header.competitions[0] && d.header.competitions[0].competitors) || [], t = {};
    cs.forEach(function (c) { t[c.homeAway] = pick2(c.team); });
    var hs = hero.style;
    if (t.home) { hs.setProperty("--mc-hl", mix2(t.home, 0.62)); hs.setProperty("--mc-sl", "rgb(" + t.home.join(",") + ")"); }
    if (t.away) {
      var h = t.home, dist = h ? Math.abs(h[0] - t.away[0]) + Math.abs(h[1] - t.away[1]) + Math.abs(h[2] - t.away[2]) : 999;
      if (dist > 90) { hs.setProperty("--mc-hr", mix2(t.away, 0.62)); hs.setProperty("--mc-sr", "rgb(" + t.away.join(",") + ")"); }
    }
  }
  var spr = false, io = null;
  function releaseCards(host) {
    if(!host||!io)return;
    host.querySelectorAll(".mc-lc").forEach(function(node){io.unobserve(node);delete node._mcTint;});
  }
  function matchStatus(m) { return m.status === "ft" ? "انتهت المباراة" : m.status === "live" ? "مباشر" : (window.KS_LIVE.statusLabel(m.status) || "لم تبدأ"); }
  function actions(m, info) {
    if (!spr) { spr = true; var sp = el("div", "mc-spr"); sp.setAttribute("aria-hidden", "true"); sp.innerHTML = SPRITE; document.body.appendChild(sp); }
    var w = el("div", "mc-root mc-lc"), tl = el("div", "mc-tabs");
    [["lineup", "shirt", "التشكيلة"], ["events", "events", "الأحداث"], ["stats", "stats", "الإحصائيات"], ["ratings", "star", "تقييم اللاعبين"]].forEach(function(t){var b=el("button","mc-tab");b.type="button";b.appendChild(icon(t[1]));b.appendChild(document.createTextNode(t[2]));b.addEventListener("click",function(ev){ev.stopPropagation();open(m,info,t[0]);});tl.appendChild(b);});
    w.appendChild(tl);return w;
  }
  function card(m, info) {
    info = info || {};
    if (!spr) { spr = true; var sp = el("div", "mc-spr"); sp.setAttribute("aria-hidden", "true"); sp.innerHTML = SPRITE; document.body.appendChild(sp); }
    var w = el("article", "mc-root mc-lc");
    var c = el("div", "mc-card");
    var top = el("header", "mc-top"); var st = el("span", "mc-muted mc-inline"); st.appendChild(icon("check")); st.appendChild(document.createTextNode(matchStatus(m) + (info.time ? " · " + info.time : ""))); top.appendChild(st); top.appendChild(el("span", "mc-league", info.compName || "")); c.appendChild(top);
    var hs = (m.status === "ft" || m.status === "live") && Number.isFinite(m.hs) ? m.hs : "-", as = (m.status === "ft" || m.status === "live") && Number.isFinite(m.as) ? m.as : "-";
    var hero = el("section", "mc-hero"); hero.setAttribute("aria-label", m.home + " " + hs + "، " + m.away + " " + as);
    hero.appendChild(el("div", "mc-hero-brand", "KORASTINE"));
    var grid = el("div", "mc-score-grid");
    function club(name, logo) { var k = el("div", "mc-club"); var cr = el("div", "mc-crest"); cr.setAttribute("aria-hidden", "true"); if (logo) cr.appendChild(logoImg(logo)); k.appendChild(cr); k.appendChild(el("div", "mc-club-name", name)); return k; }
    grid.appendChild(club(m.home, m.homeLogo));
    var sc = el("div", "mc-score"); sc.appendChild(el("strong", null, hs + " : " + as)); sc.appendChild(el("span", "mc-ft", m.status === "ft" ? "FT" : matchStatus(m))); var pk = el("span", "mc-ft", window.KS_LIVE.penaltyLabel(m)); pk.hidden = !pk.textContent; sc.appendChild(pk); grid.appendChild(sc);
    grid.appendChild(club(m.away, m.awayLogo));
    hero.appendChild(grid); hero.appendChild(el("div", "mc-hero-bottom", "MATCH CENTER")); hero.appendChild(el("div", "mc-team-stripe")); c.appendChild(hero);
    var tl = el("div", "mc-tabs");
    [["lineup", "shirt", "التشكيلة"], ["events", "events", "الأحداث"], ["stats", "stats", "الإحصائيات"], ["ratings", "star", "تقييم اللاعبين"]].forEach(function (t) {
      var b = el("button", "mc-tab"); b.type = "button"; b.appendChild(icon(t[1])); b.appendChild(document.createTextNode(t[2]));
      b.addEventListener("click", function (ev) { ev.stopPropagation(); open(m, info, t[0]); }); tl.appendChild(b);
    });
    c.appendChild(tl);
    hero.style.cursor = "pointer"; hero.setAttribute("role", "button"); hero.tabIndex = 0;
    hero.setAttribute("aria-label", "مركز المباراة: " + m.home + " ضد " + m.away);
    hero.addEventListener("click", function () { open(m, info, "lineup"); });
    hero.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(m, info, "lineup"); } });
    w.appendChild(c);
    if (!info.skipTint && m.eid && typeof IntersectionObserver !== "undefined") {
      if (!io) io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); var f = e.target._mcTint; delete e.target._mcTint; if (f&&e.target.isConnected) f(); }); }, { rootMargin: "200px" });
      w._mcTint = function () { getSummary(m, false).then(function (v) { if(w.isConnected)tintHero(hero, v && v.data); }, function () {}); };
      io.observe(w);
    }
    return w;
  }

  /* ===== بناء الشاشة ===== */
  var ov = null, cur = null, isolated = [], cur0 = null;
  function isolateBackground() {
    Array.prototype.forEach.call(document.body.children, function(node) {
      if (node === ov || node.hasAttribute("inert")) return;
      node.setAttribute("inert", ""); isolated.push(node);
    });
  }
  function close() {
    if (!ov || ov.hidden) return;
    ov.hidden = true; ov.innerHTML = ""; document.body.classList.remove("mc-lock"); cur = null;
    isolated.forEach(function(node){node.removeAttribute("inert");}); isolated = [];
    try { if (cur0 && cur0.isConnected && cur0.focus) cur0.focus(); } catch (e) {}
  }
  document.addEventListener("keydown", function (e) {
    if (!ov || ov.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key !== "Tab") return;
    var items = Array.prototype.filter.call(ov.querySelectorAll('button,a[href],input,select,textarea,[tabindex]'),function(node){return !node.disabled && node.tabIndex >= 0 && node.getClientRects().length;});
    if (!items.length) { e.preventDefault(); ov.focus(); return; }
    var i = items.indexOf(document.activeElement);
    if (i < 0 || (e.shiftKey && i === 0) || (!e.shiftKey && i === items.length - 1)) {
      e.preventDefault(); items[e.shiftKey ? items.length - 1 : 0].focus();
    }
  });

  function logoImg(src, cls) { var i = el("img"); i.src = src || ""; i.alt = ""; i.decoding = "async"; i.addEventListener("error", function () { if (i.parentNode) i.parentNode.removeChild(i); }); return i; }

  function state(box, kind, msg, retry) {
    box.innerHTML = "";
    var s = el("div", "mc-state");
    if (kind === "load") { s = el("div", "mc-skel"); s.setAttribute("aria-busy", "true"); for (var i = 0; i < 5; i++) s.appendChild(el("i")); s.setAttribute("aria-label", "بنحمّل…"); }
    else { s.appendChild(el("strong", null, kind === "err" ? "مقدرناش نجيب البيانات" : "غير متاح")); s.appendChild(el("span", null, msg)); if (retry) { var b = el("button", "mc-retry", "جرّب تاني"); b.type = "button"; b.addEventListener("click", retry); s.appendChild(b); } }
    box.appendChild(s);
  }

  /* H2H: historical results only, scoped to the verified source coverage. */
  var h2hCache=new Map();
  function h2hTeamKey(comp,name){
    var aliases={"National Bank":"National Bank of Egypt","Al Ahly SC":"Al Ahly","Al Sharkeyah-ENPPI":"Enppi","Petrojet-Suez":"Petrojet","Abo Qir Semad":"Abu Qair Semad","Asyut Petroleum":"Asyut Petrol","Al Mokawloon Al Arab":"El Mokawloon","Tala'ea El Gaish":"El Geish","Ghazl Al Mahalla":"Ghazl El Mehalla","Al Masry SC":"AL Masry","Al Qanah":"Olympic El Qanah","Wadi Degla FC":"Wadi Degla","Al Ittihad Alexandria":"Al Ittihad","ZED FC":"Masr","Modern Sport FC":"Future FC"};
    if(/^(egy|egycup|egylc|egysuper)$/.test(comp))name=aliases[name]||name;
    return ratingTeamKey(comp,name).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").replace(/[’']/g,"").replace(/[-.]/g," ").replace(/\s+/g," ").trim();
  }
  function h2hSelect(d,m){
    var archive=d&&d.source==="ESPN"&&d.competition==="archive"&&m.source==="espn"&&m.eid;
    if(!d||(!archive&&(d.source!=="FotMob"||d.competition!==m.comp))||d.version!==1||!Number.isFinite(d.at)||!d.teams||!Array.isArray(d.matches)||!Number.isFinite(m.date))return null;
    function nameKeys(side){return [m[side+"Raw"],m[side]].filter(Boolean).map(function(n){return h2hTeamKey(m.comp,n)}).filter(Boolean)}
    function matchesName(id,keys){return Array.isArray(d.teams[id])&&d.teams[id].some(function(n){return keys.indexOf(h2hTeamKey(m.comp,n))>=0})}
    var pair=null;
    if(!archive&&Array.isArray(d.fixtures)){
      var candidates=d.fixtures.filter(function(r){return Array.isArray(r)&&r.length===4&&Math.abs(r[1]-m.date)<=300000&&matchesName(r[2],nameKeys("home"))&&matchesName(r[3],nameKeys("away"))});
      if(candidates.length===1)pair=candidates[0];
    }
    function resolve(side){
      if(archive){var eid=String(m[side+"Id"]||"");return /^\d+$/.test(eid)&&Array.isArray(d.teams[eid])?eid:null}
      if(pair)return pair[side==="home"?2:3];
      var explicit=String(m["provider"+(side==="home"?"Home":"Away")+"Id"]||"");
      // When fixture identity is from the same provider, its match ID is authoritative.
      // For older cached fixtures, resolve both teams from the verified fixture list separately.
      if(m.source==="fotmob"&&m.fotmobId&&Array.isArray(d.fixtures)){
        var own=d.fixtures.find(function(r){return Array.isArray(r)&&String(r[0])===String(m.fotmobId)&&Math.abs(r[1]-m.date)<=300000});
        if(own&&Array.isArray(d.teams[own[side==="home"?2:3]]))return own[side==="home"?2:3];
      }
      if(/^\d+$/.test(explicit)&&Array.isArray(d.teams[explicit]))return explicit;
      var keys=[m[side+"Raw"],m[side]].filter(Boolean).map(function(n){return h2hTeamKey(m.comp,n)}).filter(Boolean);
      var hits=Object.keys(d.teams).filter(function(id){return /^\d+$/.test(id)&&Array.isArray(d.teams[id])&&d.teams[id].some(function(n){return keys.indexOf(h2hTeamKey(m.comp,n))>=0})});
      return hits.length===1?hits[0]:null;
    }
    var h=resolve("home"),a=resolve("away");if(!h||!a||h===a)return null;
    var limit=Math.min(m.date,Date.now()),seen=new Set();
    var rows=d.matches.filter(function(r){return Array.isArray(r)&&r.length===7&&/^\d+$/.test(String(r[0]))&&Number.isFinite(r[1])&&r[1]<limit&&((r[2]===h&&r[3]===a)||(r[2]===a&&r[3]===h))&&Number.isInteger(r[4])&&r[4]>=0&&r[4]<=99&&Number.isInteger(r[5])&&r[5]>=0&&r[5]<=99&&typeof r[6]==="string"&&/^[a-z0-9.]+$/.test(r[6])}).sort(function(x,y){return y[1]-x[1]}).filter(function(r){if(seen.has(r[0]))return false;seen.add(r[0]);return true}).slice(0,5);
    var hw=0,aw=0,draw=0,hg=0,ag=0;
    rows.forEach(function(r){var x=r[2]===h?r[4]:r[5],y=r[2]===h?r[5]:r[4];hg+=x;ag+=y;if(x>y)hw++;else if(y>x)aw++;else draw++});
    return {rows:rows,h:h,a:a,hw:hw,aw:aw,draw:draw,hg:hg,ag:ag,at:d.at};
  }
  function h2hFixtureKey(m){
    var id=String(m.source==="espn"?m.eid:m.source==="fotmob"?m.fotmobId||m.sourceId:m.sourceId||"");
    return String(m.source||"unknown")+"|"+(id||String(m.date)+"|"+String(m.homeRaw||m.home)+"|"+String(m.awayRaw||m.away));
  }
  function h2hPairSelect(d,m){
    if(!d||d.version!==1||d.competition!==m.comp||!d.entries)return null;
    var e=d.entries[h2hFixtureKey(m)];
    if(!e||e.source!==m.source||!Number.isFinite(e.date)||Math.abs(e.date-m.date)>300000||!Array.isArray(e.matches)||!e.homeId||!e.awayId||e.homeId===e.awayId)return null;
    var h=String(e.homeId),a=String(e.awayId);
    if(m.source==="espn"&&(String(m.homeId)!==h||String(m.awayId)!==a))return null;
    if(m.source==="fotmob"&&m.providerHomeId&&m.providerAwayId&&(String(m.providerHomeId)!==h||String(m.providerAwayId)!==a))return null;
    if(h2hTeamKey(m.comp,e.home)!==h2hTeamKey(m.comp,m.homeRaw||m.home)||h2hTeamKey(m.comp,e.away)!==h2hTeamKey(m.comp,m.awayRaw||m.away))return null;
    var seen=new Set(),rows=e.matches.filter(function(r){return Array.isArray(r)&&r.length===7&&/^\d+$/.test(String(r[0]))&&Number.isFinite(r[1])&&r[1]<Math.min(m.date,Date.now())&&((r[2]===h&&r[3]===a)||(r[2]===a&&r[3]===h))&&[r[4],r[5]].every(function(n){return Number.isInteger(n)&&n>=0&&n<=99})&&typeof r[6]==="string"&&/^[a-z0-9.]+$/.test(r[6])}).sort(function(x,y){return y[1]-x[1]}).filter(function(r){if(seen.has(r[0]))return false;seen.add(r[0]);return true}).slice(0,5);
    var hw=0,aw=0,draw=0,hg=0,ag=0;rows.forEach(function(r){var x=r[2]===h?r[4]:r[5],y=r[2]===h?r[5]:r[4];hg+=x;ag+=y;if(x>y)hw++;else if(y>x)aw++;else draw++});
    return {rows:rows,h:h,a:a,hw:hw,aw:aw,draw:draw,hg:hg,ag:ag,at:e.at,labels:e.labels||{},checked:true};
  }
  function h2hBest(a,b){
    if(!a)return b;if(!b)return a;if(a.rows.length!==b.rows.length)return a.rows.length>b.rows.length?a:b;
    for(var i=0;i<a.rows.length;i++){if(a.rows[i][1]!==b.rows[i][1])return a.rows[i][1]>b.rows[i][1]?a:b}
    return b.checked?b:a;
  }
  function h2hRead(key,path,valid){
    var c=h2hCache.get(key);if(c&&Date.now()-c.at<300000)return c.p;
    var ctl=new AbortController(),timer=setTimeout(function(){ctl.abort()},8000);
    var p=fetch(path,{cache:"no-store",signal:ctl.signal}).then(function(r){if(!r.ok)throw Error("H2H HTTP "+r.status);return r.json()}).then(function(d){if(!valid(d))throw Error("invalid H2H snapshot");return d}).catch(function(e){h2hCache.delete(key);throw e}).finally(function(){clearTimeout(timer)});
    h2hCache.set(key,{at:Date.now(),p:p});while(h2hCache.size>6)h2hCache.delete(h2hCache.keys().next().value);return p;
  }
  function fetchH2H(m){
    if(!/^[a-z0-9.]+$/.test(m.comp))return Promise.resolve(null);
    var error=null;
    return h2hRead(m.comp,"provider-data/h2h."+m.comp+".json",function(d){return d&&d.source==="FotMob"&&d.version===1&&d.competition===m.comp&&d.teams&&Array.isArray(d.matches)}).then(function(d){return h2hSelect(d,m)},function(e){error=e;return null}).then(function(r){
      if(r&&r.rows.length===5)return r;
      var pair=h2hRead("pairs:"+m.comp,"provider-data/h2h-pairs."+m.comp+".json",function(d){return d&&d.version===1&&d.competition===m.comp&&d.entries}).then(function(d){return h2hPairSelect(d,m)},function(){return null});
      var archive=m.source==="espn"&&m.eid?h2hRead("archive","provider-data/h2h-archive.json",function(d){return d&&d.source==="ESPN"&&d.version===1&&d.competition==="archive"&&d.teams&&Array.isArray(d.matches)}).then(function(d){return h2hSelect(d,m)},function(){return null}):Promise.resolve(null);
      return Promise.all([pair,archive]).then(function(xs){var best=h2hBest(h2hBest(r,xs[1]),xs[0]);if(!best&&error)throw error;return best});
    });
  }
  function paintH2H(box,m,result){
    box.textContent="";
    if(!result||!result.rows.length){state(box,"na",result&&result.checked?"لا توجد مواجهات سابقة مؤكدة في السجل المتاح للمباراة.":"المواجهات السابقة مش متاحة بشكل مؤكد في البيانات الحالية.",function(){h2hCache.delete(m.comp);h2hCache.delete("archive");h2hCache.delete("pairs:"+m.comp);state(box,"load");fetchH2H(m).then(function(r){if(box.isConnected)paintH2H(box,m,r)}).catch(function(){if(box.isConnected)state(box,"err","تعذر تحميل المواجهات السابقة. اقفل المركز وافتحه تاني.")})});return}
    var section=el("div","mc-h2h mc-section");
    section.appendChild(el("h3",null,"آخر "+ar(result.rows.length)+" مواجهات متاحة"));
    var summary=el("div","mc-h2h-summary");
    [[m.home,result.hw,"mc-green"],["تعادل",result.draw,"mc-muted"],[m.away,result.aw,"mc-blue"]].forEach(function(t){var cell=el("div");cell.appendChild(el("strong",t[2],ar(t[1])));cell.appendChild(el("span",null,t[0]));summary.appendChild(cell)});
    section.appendChild(summary);
    section.appendChild(el("p","mc-caption","الأهداف في المواجهات المعروضة: "+m.home+" "+ar(result.hg)+" · "+m.away+" "+ar(result.ag)));
    result.rows.forEach(function(r){
      var same=r[2]===result.h,wrap=el("div","mc-h2h-result"),meta=el("div","mc-h2h-meta");
      meta.appendChild(el("span",null,new Date(r[1]).toLocaleDateString("ar-EG",{day:"numeric",month:"short",year:"numeric"})));
      var comp=window.KS_LIVE&&window.KS_LIVE.COMPS.find(function(c){return c.id===r[6]||c.id==="uefa.nations"&&r[6].indexOf("uefa.nations.")===0});meta.appendChild(el("span",null,comp?comp.name:(result.labels&&result.labels[r[6]]||"بطولة أخرى")));wrap.appendChild(meta);
      var line=el("div","mc-h2h-line");
      function side(name,logo){var item=el("div","mc-h2h-team");if(logo)item.appendChild(logoImg(logo));item.appendChild(el("span",null,name));return item}
      line.appendChild(side(same?m.home:m.away,same?m.homeLogo:m.awayLogo));var score=el("bdi","mc-h2h-score",r[4]+" – "+r[5]);score.dir="ltr";line.appendChild(score);line.appendChild(side(same?m.away:m.home,same?m.awayLogo:m.homeLogo));wrap.appendChild(line);section.appendChild(wrap);
    });
    section.appendChild(el("p","mc-caption","مباريات من البطولات والمواسم المتاحة فقط. الأرقام حسب النتيجة المسجلة، دون احتساب فائز ركلات الترجيح."));
    box.appendChild(section);
  }
  function open(m, info, startTab) {
    info = info || {};
    if (!ov || ov.hidden) cur0 = document.activeElement;
    if (!ov) { ov = el("div", "mc-ov"); ov.hidden = true; document.body.appendChild(ov); }
    ov.innerHTML = SPRITE;
    var root = el("div", "mc-root");
    var bar = el("div", "mc-bar"); var bk = el("button", "mc-back"); bk.type = "button"; bk.appendChild(icon("arrow")); bk.appendChild(document.createTextNode("رجوع")); bk.addEventListener("click", close); bar.appendChild(bk); root.appendChild(bar);
    var card = el("main", "mc-card"); card.setAttribute("aria-label", "مركز المباراة");
    var top = el("header", "mc-top"); var st = el("span", "mc-muted mc-inline"); st.appendChild(icon("check")); st.appendChild(document.createTextNode(matchStatus(m))); top.appendChild(st); top.appendChild(el("span", "mc-league", info.compName || "")); card.appendChild(top);
    var hs = (m.status === "ft" || m.status === "live") && Number.isFinite(m.hs) ? m.hs : "-", as = (m.status === "ft" || m.status === "live") && Number.isFinite(m.as) ? m.as : "-";
    var hero = el("section", "mc-hero"); hero.setAttribute("aria-label", m.home + " " + hs + "، " + m.away + " " + as + "، " + matchStatus(m));
    hero.appendChild(el("div", "mc-hero-brand", "KORASTINE"));
    var grid = el("div", "mc-score-grid");
    function club(name, logo) { var c = el("div", "mc-club"); var cr = el("div", "mc-crest"); cr.setAttribute("aria-hidden", "true"); if (logo) cr.appendChild(logoImg(logo)); c.appendChild(cr); c.appendChild(el("div", "mc-club-name", name)); return c; }
    grid.appendChild(club(m.home, m.homeLogo));
    var sc = el("div", "mc-score"); sc.appendChild(el("strong", null, hs + " : " + as)); sc.appendChild(el("span", "mc-ft", m.status === "ft" ? "FT" : matchStatus(m))); var pk = el("span", "mc-ft", window.KS_LIVE.penaltyLabel(m)); pk.hidden = !pk.textContent; sc.appendChild(pk); grid.appendChild(sc);
    grid.appendChild(club(m.away, m.awayLogo));
    hero.appendChild(grid); hero.appendChild(el("div", "mc-hero-bottom", "MATCH CENTER")); hero.appendChild(el("div", "mc-team-stripe")); card.appendChild(hero);

    var TABS = [["lineup", "shirt", "التشكيلة"], ["events", "events", "الأحداث"], ["stats", "stats", "الإحصائيات"], ["ratings", "star", "تقييم اللاعبين"], ["h2h", "h2h", "المواجهات"]];
    var tl = el("div", "mc-tabs"); tl.setAttribute("role", "tablist"); tl.setAttribute("aria-label", "تفاصيل المباراة");
    var tabs = [], panels = {}, painted = {}, data = null, pending = null;
    TABS.forEach(function (t, i) {
      var b = el("button", "mc-tab"); b.type = "button"; b.id = "mc-tab-" + t[0]; b.setAttribute("role", "tab"); b.setAttribute("aria-controls", "mc-panel-" + t[0]); b.setAttribute("aria-selected", i === 0 ? "true" : "false"); b.tabIndex = i === 0 ? 0 : -1;
      b.appendChild(icon(t[1])); b.appendChild(document.createTextNode(t[2])); tl.appendChild(b); tabs.push(b);
      var p = el("section", "mc-panel"); p.id = "mc-panel-" + t[0]; p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", b.id); p.hidden = i !== 0; panels[t[0]] = p; b._k = t[0];
    });
    card.appendChild(tl); TABS.forEach(function (t) { card.appendChild(panels[t[0]]); });
    root.appendChild(card);
    ov.appendChild(root);
    ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "مركز المباراة"); ov.tabIndex = -1;
    ov.hidden = false; isolateBackground(); document.body.classList.add("mc-lock"); ov.scrollTop = 0;
    cur = m;

    function activate(tab, focus) {
      tabs.forEach(function (x) { var on = x === tab; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; panels[x._k].hidden = !on; });
      if (focus) tab.focus();
      ensure(tab._k);
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { activate(tab); });
      tab.addEventListener("keydown", function (e) {
        var n; if (e.key === "ArrowLeft") n = (i + 1) % tabs.length; else if (e.key === "ArrowRight") n = (i - 1 + tabs.length) % tabs.length; else if (e.key === "Home") n = 0; else if (e.key === "End") n = tabs.length - 1; else return;
        e.preventDefault(); activate(tabs[n], true);
      });
    });

    /* الملخص: روابط حقيقية بس */
    function paintVideo() {
      var p = panels.video; p.innerHTML = "";
      var list = el("div", "mc-video-list"), n = 0;
      function row(url, title, cap) {
        var a = el("a", "mc-video"); a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
        var pl = el("span", "mc-play"); pl.appendChild(icon("play")); a.appendChild(pl);
        var cp = el("span", "mc-video-copy"); cp.appendChild(el("strong", null, title)); cp.appendChild(el("span", "mc-caption", cap)); a.appendChild(cp);
        a.appendChild(icon("arrow", "mc-arrow")); list.appendChild(a); n++;
      }
      var v = info.video || {};
      if (v.sum) row(v.sum.url, "ملخص المباراة", v.sum.label);
      if (v.goals) row(v.goals.url, "أهداف المباراة", v.goals.label);
      var ev = data && data.data && data.data.videos && data.data.videos[0], eu = ev && ev.links && ev.links.web && ev.links.web.href;
      if (eu && /^https:\/\/(www\.)?espn\.com\//.test(eu)) row(eu, "فيديو من ESPN", ev.headline || "ESPN");
      if (!n) {
        var off = el("div", "mc-video mc-off"); var pl = el("span", "mc-play"); pl.appendChild(icon("play")); off.appendChild(pl);
        var cp = el("span", "mc-video-copy"); cp.appendChild(el("strong", null, "الملخص لسه مش متاح")); cp.appendChild(el("span", "mc-caption", "القناة الرسمية لسه منزلتش فيديو للماتش ده")); off.appendChild(cp); list.appendChild(off);
      }
      p.appendChild(list);
      if (info.video && info.video.search) { var mo = el("p", "mc-video-more"); var a = el("a", null, "بحث يوتيوب عن الماتش"); a.href = info.video.search; a.target = "_blank"; a.rel = "noopener noreferrer"; mo.appendChild(a); p.appendChild(mo); }
    }

    function needData(k, render) {
      var box = panels[k];
      if (!m.eid) { state(box, "na", "مصدر البيانات الحالي مش بيدّي تفاصيل للدوري ده."); return; }
      if (data) { render(box, data.data); return; }
      state(box, "load");
      load().then(function () { if (cur !== m) return; render(box, data.data); }, function () { if (cur !== m) return; state(box, "err", "حصلت مشكلة في الاتصال.", function () { painted = {}; pending = null; ensure(k); }); });
    }
    function hx(s) { return /^[0-9a-f]{6}$/i.test(s || "") ? [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)] : null; }
    function lum(c) { return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; }
    function pick(t) { var a = hx(t && t.color), b = hx(t && t.alternateColor), L; if (a && (L = lum(a)) > 0.07 && L < 0.85) return a; if (b && (L = lum(b)) > 0.07 && L < 0.85) return b; return null; }
    function mix(c, k) { var bg = [17, 30, 40]; return "rgb(" + c.map(function (v, i) { return Math.round(v * k + bg[i] * (1 - k)); }).join(",") + ")"; }
    function tint(d) {
      var cs = (d && d.header && d.header.competitions && d.header.competitions[0] && d.header.competitions[0].competitors) || [], t = {};
      cs.forEach(function (c) { t[c.homeAway] = pick(c.team); });
      var hs = hero.style;
      if (t.home) { hs.setProperty("--mc-hl", mix(t.home, 0.62)); hs.setProperty("--mc-sl", "rgb(" + t.home.join(",") + ")"); }
      if (t.away) {
        var h = t.home, dist = h ? Math.abs(h[0] - t.away[0]) + Math.abs(h[1] - t.away[1]) + Math.abs(h[2] - t.away[2]) : 999;
        if (dist > 90) { hs.setProperty("--mc-hr", mix(t.away, 0.62)); hs.setProperty("--mc-sr", "rgb(" + t.away.join(",") + ")"); }
      }
    }
    function load() {
      if (data) return Promise.resolve(data);
      if (pending) return pending;
      pending = getSummary(m, false).then(function (v) { data = v; pending = null; try { tint(v && v.data); var cs = v && v.data && v.data.header && v.data.header.competitions && v.data.header.competitions[0] && v.data.header.competitions[0].competitors || []; var ht = cs.find(function(c){return c.homeAway==="home";}), at = cs.find(function(c){return c.homeAway==="away";}); function ps(c){var x=c&&c.shootoutScore;return typeof x==="number"||typeof x==="string"&&/^\d+$/.test(x.trim())?Number(x):NaN;} var ph=ps(ht),pa=ps(at); if(Number.isInteger(ph)&&Number.isInteger(pa)&&ph>=0&&pa>=0&&ph!==pa){m.ph=ph;m.pa=pa;pk.textContent=window.KS_LIVE.penaltyLabel(m);pk.hidden=!pk.textContent;} } catch (e) {} return v; }, function (e) { pending = null; throw e; });
      return pending;
    }

    function paintEvents(box, d) {
      var ev = parseEvents(d, m); box.innerHTML = "";
      if (!ev.rows.length) { state(box, "na", "مفيش أحداث متسجلة للماتش ده في المصدر."); return; }
      var sec = el("div", "mc-section");
      var th = el("div", "mc-team-head"); th.appendChild(el("span", "mc-green", m.home)); th.appendChild(el("span", "mc-muted", "الأحداث")); th.appendChild(el("span", "mc-blue", m.away)); sec.appendChild(th);
      var pe = el("div", "mc-period"); pe.appendChild(document.createTextNode("نهاية المباراة")); if (!isNaN(ev.hs) && !isNaN(ev.as)) { pe.appendChild(document.createTextNode(" · ")); pe.appendChild(el("bdi", null, ev.hs + "–" + ev.as)); } sec.appendChild(pe); var penalty = window.KS_LIVE.penaltyLabel(m); if (penalty) sec.appendChild(el("div","mc-period",penalty));
      ev.rows.slice().reverse().forEach(function (r) {
        if (r.k === "ht") { var h = el("div", "mc-period"); h.appendChild(document.createTextNode("نهاية الشوط الأول")); if (ev.tally) { h.appendChild(document.createTextNode(" · ")); h.appendChild(el("bdi", null, r.h + "–" + r.a)); } sec.appendChild(h); return; }
        var row = el("div", "mc-event");
        var L = el("div", "mc-left"), M = el("div", "mc-minute", r.min), R = el("div", "mc-right");
        var cell = r.side === "away" ? R : L;
        cell.appendChild(document.createTextNode(r.label));
        if (r.sub) cell.appendChild(el("small", "mc-sub", r.sub));
        if (r.k === "goal" && ev.tally) { var sm = el("small", null, r.h + "–" + r.a); sm.dir = "ltr"; cell.appendChild(sm); }
        row.appendChild(L); row.appendChild(M); row.appendChild(R); sec.appendChild(row);
      });
      var s0 = el("div", "mc-period"); s0.appendChild(document.createTextNode("بداية المباراة · ")); s0.appendChild(el("bdi", null, "0′")); sec.appendChild(s0);
      box.appendChild(sec);
    }

    function paintMomentum(holder,result){
      holder.textContent="";var sec=el("section","mc-momentum");sec.appendChild(el("h3",null,"الضغط الهجومي · Momentum"));
      if(!result){sec.appendChild(el("p","mc-momentum-muted",m.status==="upcoming"?"المؤشر يتاح بعد بداية المباراة عند توفر البيانات.":"مؤشر الضغط والنشاط الهجومي مش متاحين للمباراة دي حاليًا."));holder.appendChild(sec);return}
      var native=result.kind==="native",legend=el("div","mc-momentum-legend");legend.appendChild(el("span","mc-green","● "+m.home));legend.appendChild(el("span","mc-blue","● "+m.away));sec.appendChild(legend);
      sec.appendChild(el("p","mc-momentum-muted",native?"مؤشر نسبي للضغط الهجومي، مش نسبة استحواذ.":"بديل: عدد التسديدات والركنيات والأهداف المسجلة خلال كل 5 دقائق، مش مؤشر ضغط مباشر."));
      var W=336,H=152,left=18,right=318,mid=76,end=result.end||90,scale=(right-left)/end;
      var svg=sv("svg",{"class":"mc-momentum-chart",viewBox:"0 0 "+W+" "+H,role:"img","aria-label":native?"مؤشر الضغط الهجومي عبر دقائق المباراة":"النشاط الهجومي المسجل لكل خمس دقائق"});
      var max=native?100:Math.max(1,...result.bins.flatMap(function(b){return b.slice(1)}));
      [20,48,76,104,132].forEach(function(y){svg.appendChild(sv("line",{x1:left,x2:right,y1:y,y2:y,"class":y===mid?"mc-momentum-axis":"mc-momentum-grid"}))});
      [0,15,30,45,60,75,90,105,120].filter(function(t){return t<=end}).forEach(function(t){var x=left+t*scale;svg.appendChild(sv("line",{x1:x,x2:x,y1:18,y2:132,"class":"mc-momentum-grid"}));svg.appendChild(sv("text",{x:x,y:145,"text-anchor":"middle","class":"mc-momentum-tick"},String(t)))});
      function bar(x,y,w,h,side,desc){var b=sv("rect",{x:x,y:y,width:Math.max(.7,w),height:Math.max(.9,h),rx:Math.min(1,w/2),"class":"mc-momentum-bar "+side});b.appendChild(sv("title",{},desc));svg.appendChild(b)}
      if(native){result.points.forEach(function(p){var x=left+p[0]*scale,v=p[1],h=Math.abs(v)*.53;if(v===0){svg.appendChild(sv("circle",{cx:x,cy:mid,r:.9,"class":"mc-momentum-zero"}));return}bar(x-scale*.35,v>0?mid-h:mid,scale*.7,h,v>0?"home":"away",p[0]+"′ · "+(v>0?m.home:m.away)+" · "+Math.abs(v))})}
      else{result.bins.forEach(function(b){var x=left+b[0]*scale+1,w=5*scale-2; if(b[1])bar(x,mid-b[1]*53/max,w,b[1]*53/max,"home",b[0]+"–"+(b[0]+5)+"′ · "+m.home+" · "+b[1]);if(b[2])bar(x,mid,w,b[2]*53/max,"away",b[0]+"–"+(b[0]+5)+"′ · "+m.away+" · "+b[2]);if(!b[1]&&!b[2])svg.appendChild(sv("line",{x1:x,x2:x+w,y1:mid,y2:mid,"class":"mc-momentum-observed"}))})}
      sec.appendChild(svg);
      var note=native?"الفراغات تعني عدم وجود قراءة مسجلة.":"الفترات بدون سجل أحداث تُترك فارغة؛ عدد الأحداث المسجلة لا يمثل كل الهجمات.";
      if(result.status==="live"){note+=" · آخر تحديث: "+new Date(result.at).toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"});if(native&&Date.now()-result.at>20*60000)note+=" (قد تكون البيانات متأخرة)";}
      sec.appendChild(el("p","mc-momentum-muted",note));
      if(!native)sec.appendChild(el("p","mc-momentum-muted","إجمالي الأحداث الهجومية المسجلة: "+result.count));
      holder.appendChild(sec);
    }
    function openStats(){
      var box=panels.stats;box.textContent="";
      var holder=el("div","mc-momentum-holder"),details=el("div");box.appendChild(holder);box.appendChild(details);
      var pendingRender=false,previous=null;
      function refresh(force){
        if(pendingRender||cur!==m||!holder.isConnected||panels.stats.hidden)return;
        pendingRender=true;
        if(!previous)holder.textContent="جاري تحميل مؤشر الضغط…";
        var p=m.status==="upcoming"?Promise.resolve(null):getNativeMomentum(m);
        var s=m.eid?getSummary(m,force):Promise.resolve(null);
        // Statistics and momentum are independent. Keep the last verified chart on failure.
        s.then(function(v){if(cur!==m||!details.isConnected)return;if(v&&v.data)paintStats(details,v.data);else state(details,"na","الإحصائيات غير متاحة للمباراة دي.");},function(){if(cur===m&&details.isConnected&&!details.children.length)state(details,"err","تعذر تحميل الإحصائيات.",function(){refresh(true)})});
        Promise.all([p,s.catch(function(){return null})]).then(function(vals){if(cur!==m||!holder.isConnected)return;var next=vals[0]||(vals[1]&&vals[1].data?momentumEvents(vals[1].data,m):null);if(next){previous=next;paintMomentum(holder,next)}else if(!previous)paintMomentum(holder,null);}).finally(function(){pendingRender=false});
      }
      refresh(false);
      if(m.status==="live"){
        var b=el("button","mc-retry mc-momentum-refresh","تحديث المؤشر");b.type="button";b.addEventListener("click",function(){refresh(true)});box.insertBefore(b,details);
        // No polling when the match center closes or the statistics tab is hidden.
        var timer=setInterval(function(){if(cur!==m||!holder.isConnected){clearInterval(timer);return}if(!panels.stats.hidden&&document.visibilityState!=="hidden")refresh(true)},45000);
      }
    }

    function paintStats(box, d) {
      var s = parseStats(d); box.innerHTML = "";
      if (!s) { state(box, "na", "الإحصائيات مش متاحة للماتش ده في المصدر."); return; }
      var sec = el("div", "mc-section");
      var th = el("div", "mc-team-head"); th.appendChild(el("span", "mc-green", "● " + m.home)); th.appendChild(el("span", "mc-blue", m.away + " ●")); sec.appendChild(th);
      if (s.pos) {
        var C = 2 * Math.PI * 39, g = C * s.pos.h / 100;
        var svg = sv("svg", { "class": "mc-possession", viewBox: "0 0 320 105", role: "img", "aria-label": "الاستحواذ: " + m.home + " " + s.pos.h + " بالمئة، " + m.away + " " + s.pos.a + " بالمئة" });
        svg.appendChild(sv("circle", { cx: 160, cy: 52, r: 39, fill: "none", stroke: "#5689dc", "stroke-width": 9 }));
        svg.appendChild(sv("circle", { cx: 160, cy: 52, r: 39, fill: "none", stroke: "#36df82", "stroke-width": 9, "stroke-dasharray": g.toFixed(3) + " " + C.toFixed(3), transform: "rotate(-90 160 52)" }));
        var gt = sv("g", { "text-anchor": "middle", "font-family": "system-ui,Tahoma,sans-serif" });
        gt.appendChild(sv("text", { x: 160, y: 56, fill: "#d9e5ef", "font-size": 11 }, "الاستحواذ"));
        gt.appendChild(sv("text", { x: 57, y: 62, "font-size": 29, "font-weight": 700, fill: "#36df82" }, s.pos.h + "%"));
        gt.appendChild(sv("text", { x: 263, y: 62, "font-size": 29, "font-weight": 700, fill: "#729eff" }, s.pos.a + "%"));
        svg.appendChild(gt); sec.appendChild(svg);
      }
      var lst = el("div"); lst.style.cssText = "display:grid;gap:12px";
      s.rows.forEach(function (r) {
        var row = el("div", "mc-stat-row"), lb = el("div", "mc-stat-label");
        lb.appendChild(el("strong", null, r.a)); lb.appendChild(el("span", null, r.n)); lb.appendChild(el("strong", null, r.b)); row.appendChild(lb);
        var br = el("div", "mc-stat-bar"); br.setAttribute("aria-hidden", "true");
        [r.a, r.b].forEach(function (n) { var i = el("i"); i.style.flex = String(r.a + r.b ? n : 1); br.appendChild(i); }); row.appendChild(br); lst.appendChild(row);
      });
      sec.appendChild(lst); box.appendChild(sec);
    }

    function paintRatings(box, d) {
      box.innerHTML = "";
      var key = "home", lu = { home: parseLineup(d, "home"), away: parseLineup(d, "away") };
      if (!lu.home && !lu.away) { state(box, "na", "التشكيل مش متاح للماتش ده في المصدر."); return; }
      var sw = el("div", "mc-team-switch"); sw.setAttribute("role", "group"); sw.setAttribute("aria-label", "اختيار الفريق لعرض التشكيل");
      var btns = {};
      [["away", m.away, m.awayLogo], ["home", m.home, m.homeLogo]].forEach(function (t) {
        var b = el("button", "mc-team-button"); b.type = "button"; b.setAttribute("data-side", t[0]); b.setAttribute("aria-pressed", t[0] === key ? "true" : "false");
        var mc = el("span", "mc-mini-crest"); mc.setAttribute("aria-hidden", "true"); if (t[2]) mc.appendChild(logoImg(t[2])); b.appendChild(mc); b.appendChild(el("span", null, t[1]));
        b.addEventListener("click", function () { key = t[0]; draw(); }); sw.appendChild(b); btns[t[0]] = b;
      });
      box.appendChild(sw);
      var holder = el("div"); box.appendChild(holder);
      function draw() {
        btns.home.setAttribute("aria-pressed", String(key === "home")); btns.away.setAttribute("aria-pressed", String(key === "away"));
        holder.innerHTML = "";
        var L = lu[key], name = key === "home" ? m.home : m.away;
        if (!L || !L.players) {
          var msg = L && L.list ? "تشكيل " + name + " مش واضح في المصدر." : "تشكيل " + name + " مش متاح في المصدر.";
          holder.appendChild(el("div", "mc-state", msg)); playerDetails(holder,d,key); return;
        }
        var svg = sv("svg", { "class": "mc-pitch", viewBox: "0 0 320 310", role: "img", "aria-label": "تشكيل " + name });
        var bg = sv("g", {}); for (var i = 0; i < 8; i++) bg.appendChild(sv("rect", { x: 0, y: i * 38.75, width: 320, height: 38.75, fill: i % 2 === 0 ? "#214536" : "#19392e" })); svg.appendChild(bg);
        var ln = sv("g", { stroke: "#8eaf9d", "stroke-width": 1, opacity: ".7", fill: "none" });
        [["rect", { x: 12, y: 10, width: 296, height: 290, rx: 2 }], ["path", { d: "M12 155H308" }], ["circle", { cx: 160, cy: 155, r: 37 }], ["rect", { x: 82, y: 10, width: 156, height: 49 }], ["rect", { x: 123, y: 10, width: 74, height: 18 }], ["rect", { x: 82, y: 251, width: 156, height: 49 }], ["rect", { x: 123, y: 282, width: 74, height: 18 }]].forEach(function (a) { ln.appendChild(sv(a[0], a[1])); });
        ln.appendChild(sv("circle", { cx: 160, cy: 155, r: 1.5, fill: "#8eaf9d" })); svg.appendChild(ln);
        var pl = sv("g", { "text-anchor": "middle", "font-family": "system-ui,sans-serif" }), desc = [];
        L.players.forEach(function (o) {
          var p = o.p, fill = key === "home" ? "#dceadf" : "#7298cb", g = sv("g", {});
          g.appendChild(sv("circle", { cx: o.x, cy: o.y, r: 16, fill: fill, stroke: "#b3c7bd" }));
          g.appendChild(sv("text", { x: o.x, y: o.y + 4, "font-size": 12, "font-weight": 700, fill: "#10251c" }, p.no));
          var mx = Math.max(6, Math.floor((o.per > 4 ? 52 : 66) / 5)), nm = p.name.length > mx ? p.name.slice(0, mx - 1) + "…" : p.name;
          g.appendChild(sv("text", { x: o.x, y: o.y + 27, "font-size": 8.5, "font-weight": 700, fill: "#eaf4ee", "class": "mc-pname" }, nm));
          var bd = (p.g ? "⚽" + (p.g > 1 ? p.g : "") : "") + (p.as ? "🅰" + (p.as > 1 ? p.as : "") : "") + (p.y ? "🟨" : "") + (p.rd ? "🟥" : "");
          if (bd) g.appendChild(sv("text", { x: o.x + 19, y: o.y - 8, "font-size": 8, "text-anchor": "start" }, bd));
          pl.appendChild(g); desc.push(p.name + " رقم " + p.no);
        });
        svg.appendChild(pl); holder.appendChild(svg);
        var sr = el("p", "mc-sr-only", name + ": " + desc.join("؛ ")); sr.setAttribute("aria-live", "polite"); holder.appendChild(sr);
        var pi = el("div", "mc-pitch-info"); var f = el("span", null, "الخطة: "); f.appendChild(el("bdi", null, L.formation)); pi.appendChild(f); pi.appendChild(el("span", null, "التشكيل الأساسي")); holder.appendChild(pi);
        holder.appendChild(el("p", "mc-note", "التقييم الرقمي غير متاح من المصدر الحالي. التشكيل والإحصائيات التالية من بيانات المباراة الفعلية.")); playerDetails(holder,d,key);
      }
      draw();
    }

    function ensure(k) {
      if (painted[k]) return; painted[k] = true;
      if (k === "lineup") { if (window.KSLineup) window.KSLineup.render(m, panels[k]); else state(panels[k], "na", "التشكيلة غير متاحة حالياً."); return; }
      if(k==="h2h"){
        var box=panels[k];state(box,"load");
        function run(){state(box,"load");fetchH2H(m).then(function(r){if(cur===m&&box.isConnected)paintH2H(box,m,r)}).catch(function(){if(cur===m&&box.isConnected)state(box,"err","تعذر تحميل المواجهات السابقة.",run)})}
        run();return;
      }
      if(k==="ratings"){
        var box=panels[k];state(box,"load");
        fetchMatchRatings(m).then(function(r){if(cur!==m||!box.isConnected)return;if(!r){needData(k,paintRatings);return}
          box.textContent="";box.appendChild(el("p","mc-note","تقييمات اللاعبين"));
          [[m.home,r.homePlayers],[m.away,r.awayPlayers]].forEach(function(team){var sec=el("section","mc-player-center");sec.appendChild(el("h3",null,team[0]));team[1].filter(function(p){return p&&typeof p.name==="string"&&Number.isFinite(p.rating)&&p.rating>0&&p.rating<=10}).forEach(function(p){var row=el("div","mc-player-summary");row.appendChild(el("span","mc-caption",p.starter?"أساسي":"بديل"));row.appendChild(el("strong",null,p.name+(p.best?" · رجل المباراة":"")));row.appendChild(el("span","mc-green",p.rating.toFixed(1)));sec.appendChild(row)});box.appendChild(sec)});
        });return;
      }
      if(k==="stats"){openStats();return;}
      needData(k, paintEvents);
    }
    var initial = tabs.find(function(x){return x._k === startTab;}) || tabs[0];
    activate(initial);
    bk.focus();
  }
  return { open: open, close: close, card: card, actions: actions, releaseCards: releaseCards };
})();
