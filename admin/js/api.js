/* Integration layer for the command center.
 *
 * Two rules hold here and nowhere else in the UI:
 *
 * 1. Nothing is invented. With no admin API configured the layer returns
 *    `not_connected` without making a single network request, so no section
 *    can render a figure, a row or a status that did not come from a server.
 *
 * 2. Nothing mutates. Every write goes through `request()` and is refused
 *    unless the server granted that exact capability in the admin session.
 *    `config.js` cannot grant one: capabilities are replaced only by the
 *    response of GET /api/admin/session.
 */

import CONFIG from "./config.js";
import { L } from "./i18n.js";

/* ------------------------------------------------------------- contracts */
/* id, method, path (relative to apiPrefix), what it is for, who owns it,
 * and whether it changes state. `guardian` contracts belong to the Guardian
 * 360 / storage / monitoring / security workstream and are consumed read-only. */

export const CONTRACTS = [
  { id: "session.get", method: "GET", path: "/session", owner: "admin", mutating: false, purpose: L("جلسة الإدارة والصلاحيات الممنوحة", "Admin session and granted capabilities") },

  { id: "health.overview", method: "GET", path: "/health/overview", owner: "admin", mutating: false, purpose: L("مؤشر صحة المنصة العام", "Overall platform health score") },
  { id: "health.services", method: "GET", path: "/health/services", owner: "admin", mutating: false, purpose: L("حالة الخدمات والواجهات", "Service and endpoint status") },
  { id: "health.incidents", method: "GET", path: "/health/incidents", owner: "admin", mutating: false, purpose: L("الحوادث المسجلة", "Recorded incidents") },

  { id: "guardian.status", method: "GET", path: "/guardian/status", owner: "guardian", mutating: false, purpose: L("حالة Guardian 360 والمراقبة", "Guardian 360 and watchdog status") },
  { id: "guardian.incidents", method: "GET", path: "/guardian/incidents", owner: "guardian", mutating: false, purpose: L("حوادث Guardian", "Guardian incidents") },
  { id: "guardian.coverage", method: "GET", path: "/guardian/coverage", owner: "guardian", mutating: false, purpose: L("تغطية المراقبة للمصادر والبطولات", "Monitored source and competition coverage") },
  { id: "guardian.identities", method: "GET", path: "/guardian/identities", owner: "guardian", mutating: false, purpose: L("تعارضات هوية الفرق والمباريات", "Team and fixture identity conflicts") },

  { id: "guardian.ai.threads", method: "GET", path: "/guardian/ai/threads", owner: "guardian", mutating: false, purpose: L("محادثات Guardian AI", "Guardian AI conversations") },
  { id: "guardian.ai.ask", method: "POST", path: "/guardian/ai/ask", owner: "guardian", mutating: true, purpose: L("إرسال سؤال إلى Guardian AI", "Ask Guardian AI") },

  { id: "repair.jobs", method: "GET", path: "/repair/jobs", owner: "admin", mutating: false, purpose: L("مهام الإصلاح التلقائي", "Auto-repair jobs") },
  { id: "repair.run", method: "POST", path: "/repair/run", owner: "admin", mutating: true, purpose: L("تشغيل إصلاح معتمد", "Run an approved repair") },

  { id: "emergency.state", method: "GET", path: "/emergency/state", owner: "admin", mutating: false, purpose: L("حالة مركز الطوارئ", "Emergency center state") },
  { id: "emergency.engage", method: "POST", path: "/emergency/engage", owner: "admin", mutating: true, purpose: L("تفعيل أو إيقاف مفتاح طارئ", "Engage or release an emergency switch") },

  { id: "matches.list", method: "GET", path: "/matches", owner: "admin", mutating: false, purpose: L("قائمة المباريات", "Match list") },
  { id: "matches.update", method: "PATCH", path: "/matches/:id", owner: "admin", mutating: true, purpose: L("تعديل بيانات مباراة", "Edit a match") },
  { id: "competitions.list", method: "GET", path: "/competitions", owner: "admin", mutating: false, purpose: L("البطولات المعتمدة", "Approved competitions") },
  { id: "competitions.update", method: "PATCH", path: "/competitions/:id", owner: "admin", mutating: true, purpose: L("تعديل بطولة", "Edit a competition") },
  { id: "logos.list", method: "GET", path: "/logos", owner: "admin", mutating: false, purpose: L("الشعارات وحالة تغطيتها", "Logos and coverage") },
  { id: "logos.upload", method: "POST", path: "/logos", owner: "admin", mutating: true, purpose: L("رفع أو استبدال شعار", "Upload or replace a logo") },
  { id: "live.feed", method: "GET", path: "/live/feed", owner: "admin", mutating: false, purpose: L("تغذية المباريات المباشرة", "Live match feed") },
  { id: "live.events", method: "GET", path: "/live/events", owner: "admin", mutating: false, purpose: L("أحداث المباريات المباشرة", "Live match events") },

  { id: "sources.list", method: "GET", path: "/sources", owner: "admin", mutating: false, purpose: L("مصادر البيانات وحالتها", "Data sources and their state") },
  { id: "sources.update", method: "PATCH", path: "/sources/:id", owner: "admin", mutating: true, purpose: L("تعديل مصدر أو أولويته", "Edit a source or its priority") },
  { id: "streaming.rights", method: "GET", path: "/streaming/rights", owner: "admin", mutating: false, purpose: L("حقوق البث المعتمدة", "Approved streaming rights") },
  { id: "streaming.update", method: "POST", path: "/streaming/rights", owner: "admin", mutating: true, purpose: L("إضافة أو سحب حق بث", "Add or revoke a streaming right") },
  { id: "predictions.summary", method: "GET", path: "/predictions/summary", owner: "admin", mutating: false, purpose: L("ملخص التوقعات والنقاط", "Predictions and points summary") },
  { id: "predictions.settle", method: "POST", path: "/predictions/settle", owner: "admin", mutating: true, purpose: L("احتساب نقاط جولة", "Settle a round of points") },

  { id: "users.list", method: "GET", path: "/users", owner: "admin", mutating: false, purpose: L("حسابات المستخدمين", "User accounts") },
  { id: "users.update", method: "PATCH", path: "/users/:id", owner: "admin", mutating: true, purpose: L("تعديل حساب أو إيقافه", "Edit or suspend an account") },
  { id: "support.tickets", method: "GET", path: "/support/tickets", owner: "admin", mutating: false, purpose: L("تذاكر الدعم الفني", "Support tickets") },
  { id: "support.reply", method: "POST", path: "/support/tickets/:id/reply", owner: "admin", mutating: true, purpose: L("الرد على تذكرة", "Reply to a ticket") },

  { id: "notifications.list", method: "GET", path: "/notifications", owner: "admin", mutating: false, purpose: L("الإشعارات المرسلة والمجدولة", "Sent and scheduled notifications") },
  { id: "notifications.send", method: "POST", path: "/notifications/send", owner: "admin", mutating: true, purpose: L("إرسال إشعار", "Send a notification") },
  { id: "analytics.overview", method: "GET", path: "/analytics/overview", owner: "admin", mutating: false, purpose: L("الزيارات والاستخدام", "Traffic and usage") },
  { id: "ads.list", method: "GET", path: "/ads", owner: "admin", mutating: false, purpose: L("الإعلانات والمواضع", "Ads and placements") },
  { id: "ads.update", method: "PATCH", path: "/ads/:id", owner: "admin", mutating: true, purpose: L("تعديل إعلان", "Edit an ad") },

  { id: "seo.status", method: "GET", path: "/seo/status", owner: "admin", mutating: false, purpose: L("حالة السيو وخريطة الموقع", "SEO and sitemap status") },
  { id: "seo.submit", method: "POST", path: "/seo/submit", owner: "admin", mutating: true, purpose: L("إرسال خريطة الموقع", "Submit the sitemap") },
  { id: "content.pages", method: "GET", path: "/content/pages", owner: "admin", mutating: false, purpose: L("صفحات المحتوى", "Content pages") },
  { id: "content.update", method: "PATCH", path: "/content/pages/:id", owner: "admin", mutating: true, purpose: L("تعديل صفحة محتوى", "Edit a content page") },

  { id: "backups.list", method: "GET", path: "/backups", owner: "admin", mutating: false, purpose: L("النسخ الاحتياطية", "Backups") },
  { id: "backups.create", method: "POST", path: "/backups", owner: "admin", mutating: true, purpose: L("إنشاء نسخة احتياطية", "Create a backup") },
  { id: "audit.list", method: "GET", path: "/audit", owner: "admin", mutating: false, purpose: L("سجل العمليات", "Audit log") },

  { id: "tests.runs", method: "GET", path: "/tests/runs", owner: "admin", mutating: false, purpose: L("نتائج الاختبارات والمحاكاة", "Test and simulation runs") },
  { id: "tests.run", method: "POST", path: "/tests/run", owner: "admin", mutating: true, purpose: L("تشغيل سيناريو محاكاة", "Run a simulation scenario") },
  { id: "schedules.list", method: "GET", path: "/schedules", owner: "admin", mutating: false, purpose: L("المهام المجدولة", "Scheduled jobs") },
  { id: "schedules.update", method: "PATCH", path: "/schedules/:id", owner: "admin", mutating: true, purpose: L("تعديل جدولة مهمة", "Edit a job schedule") },
  { id: "flags.list", method: "GET", path: "/flags", owner: "admin", mutating: false, purpose: L("مفاتيح المزايا", "Feature flags") },
  { id: "flags.update", method: "PATCH", path: "/flags/:id", owner: "admin", mutating: true, purpose: L("تفعيل أو تعطيل ميزة", "Toggle a feature flag") },

  { id: "performance.metrics", method: "GET", path: "/performance/metrics", owner: "admin", mutating: false, purpose: L("مقاييس الأداء", "Performance metrics") },
  { id: "security.posture", method: "GET", path: "/security/posture", owner: "admin", mutating: false, purpose: L("وضع الأمان والفحوصات", "Security posture and checks") },
  { id: "settings.get", method: "GET", path: "/settings", owner: "admin", mutating: false, purpose: L("إعدادات المنصة", "Platform settings") },
  { id: "settings.update", method: "PATCH", path: "/settings", owner: "admin", mutating: true, purpose: L("تعديل إعدادات المنصة", "Update platform settings") }
];

const BY_ID = new Map(CONTRACTS.map(c => [c.id, c]));

export function contract(id) {
  return BY_ID.get(id) || null;
}

export function contractsFor(ids) {
  return (ids || []).map(contract).filter(Boolean);
}

/* --------------------------------------------------------------- session */

let accessToken=null;
export function clearSession(){accessToken=null;state.connected=false;state.capabilities={};}
export async function signIn(email,password){
 clearSession();const response=await fetch(CONFIG.apiBase+'/auth/v1/token?grant_type=password',{method:'POST',credentials:'omit',cache:'no-store',headers:{apikey:CONFIG.publishableKey,'Content-Type':'application/json'},body:JSON.stringify({email,password}),signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('SIGN_IN_FAILED');const data=await response.json();if(typeof data.access_token!=='string')throw Error('SIGN_IN_FAILED');accessToken=data.access_token;const probe=await probeSession();if(probe.state!=='ok'){clearSession();throw Error('ADMIN_ACCESS_DENIED');}return probe;
}
const PKCE_KEY="ks_admin_pkce_v1";
const b64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
export async function startGoogle(){
 clearSession();
 const verifier=b64url(crypto.getRandomValues(new Uint8Array(48)));
 const challenge=b64url(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier))));
 const redirect=location.origin+location.pathname;
 sessionStorage.setItem(PKCE_KEY,JSON.stringify({verifier,created:Date.now(),redirect}));
 const url=new URL(CONFIG.apiBase+"/auth/v1/authorize");
 url.search=new URLSearchParams({provider:"google",redirect_to:redirect,code_challenge:challenge,code_challenge_method:"s256"}).toString();
 location.assign(url.href);
}
export async function finishGoogle(){
 const url=new URL(location.href),code=url.searchParams.get("code"),error=url.searchParams.get("error")||url.searchParams.get("error_code");
 if(!code&&!error)return false;
 const raw=sessionStorage.getItem(PKCE_KEY);sessionStorage.removeItem(PKCE_KEY);
 for(const k of ["code","error","error_code","error_description"])url.searchParams.delete(k);
 history.replaceState(null,"",url.pathname+url.search+url.hash);
 if(error||!raw)throw Error("GOOGLE_CALLBACK_FAILED");
 const saved=JSON.parse(raw);
 if(typeof saved.verifier!=="string"||Date.now()-saved.created>600000||saved.redirect!==location.origin+location.pathname)throw Error("GOOGLE_CALLBACK_EXPIRED");
 const r=await fetch(CONFIG.apiBase+"/auth/v1/token?grant_type=pkce",{method:"POST",credentials:"omit",cache:"no-store",headers:{apikey:CONFIG.publishableKey,"Content-Type":"application/json"},body:JSON.stringify({auth_code:code,code_verifier:saved.verifier}),signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error("GOOGLE_EXCHANGE_FAILED");
 const data=await r.json();if(typeof data.access_token!=="string")throw Error("GOOGLE_EXCHANGE_FAILED");
 accessToken=data.access_token;
 if((await probeSession()).state!=="ok"){clearSession();throw Error("ADMIN_ACCESS_DENIED");}
 return true;
}

const state = {
  apiBase: "",
  connected: false,
  capabilities: {},
  lastProbe: null,
  lastError: null
};

export function configure(cfg = {}) {
  state.apiBase = String(cfg.apiBase || "").replace(/\/+$/, "");
  state.capabilities = {};
  state.connected = false;
}

configure(CONFIG);

export function apiState() {
  return {
    apiBase: state.apiBase,
    connected: state.connected,
    lastProbe: state.lastProbe,
    lastError: state.lastError,
    capabilityCount: Object.keys(state.capabilities).filter(k => state.capabilities[k] === true).length
  };
}

export function isConnected() {
  return state.connected === true;
}

export function capability(name) {
  return state.capabilities[name] === true;
}

export function canMutate(contractId) {
  const c = contract(contractId);
  if (!c) return false;
  if (!c.mutating) return true;
  return state.connected && capability(contractId);
}

export class AdminLocked extends Error {
  constructor(contractId) {
    super("ADMIN_ACTION_LOCKED: " + contractId);
    this.name = "AdminLocked";
    this.contractId = contractId;
  }
}

export class NotConnected extends Error {
  constructor(contractId) {
    super("ADMIN_API_NOT_CONNECTED: " + contractId);
    this.name = "NotConnected";
    this.contractId = contractId;
  }
}

/* The only place in the admin UI that talks to a network endpoint. */
export async function request(contractId, options = {}) {
  const c = contract(contractId);
  if (!c) throw new Error("UNKNOWN_CONTRACT: " + contractId);

  if (c.mutating && !canMutate(contractId)) throw new AdminLocked(contractId);
  if (!state.apiBase) throw new NotConnected(contractId);
  if (!accessToken) throw new NotConnected(contractId);
  if(c.mutating)throw new AdminLocked(contractId);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONFIG.requestTimeoutMs || 6000);
  try {
    const response = await fetch(state.apiBase + (CONFIG.apiPrefix || "/api/admin") + c.path, {
      method: c.method,
      credentials: "omit", cache: "no-store", redirect: "error",
      headers: { Accept: "application/json", apikey: CONFIG.publishableKey, Authorization: "Bearer "+accessToken },
      body: c.method === "GET" ? undefined : JSON.stringify(options.body || {}),
      signal: controller.signal
    });
    if(response.status===401||response.status===403)clearSession();
    if (!response.ok) throw new Error("ADMIN_API_" + response.status);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

/* Reads the admin session. Until it succeeds every section stays
 * not-connected, and no capability exists. */
export async function probeSession() {
  state.lastProbe = new Date().toISOString();
  if (!state.apiBase || !accessToken) {
    state.connected = false;
    state.lastError = "not_configured";
    return { state: "not_connected", reason: "not_configured" };
  }
  try {
    const data = await request("session.get");
    state.capabilities = Object.assign({}, (data && data.capabilities) || {});
    state.connected = true;
    state.lastError = null;
    return { state: "ok", capabilities: state.capabilities };
  } catch (error) {
    state.connected = false;
    state.capabilities = {};
    state.lastError = error.name + ": " + error.message;
    return { state: "error", reason: state.lastError };
  }
}
