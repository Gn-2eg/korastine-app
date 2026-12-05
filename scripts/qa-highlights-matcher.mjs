/* Highlights matcher regression. Titles are copied from the live /highlights feed (5 Dec 2026). */
import { createRequire } from "node:module";
const KSHL = createRequire(import.meta.url)("../highlights.js");
const REV = { __fwd: { Villarreal: "فياريال", "Real Sociedad": "ريال سوسيداد", Ajman: "عجمان", Frosinone: "فروزينوني", "Inter Milan": "إنتر" } };
Object.keys(REV.__fwd).forEach(k => { (REV[REV.__fwd[k]] = REV[REV.__fwd[k]] || []).push(k); });
const H = 3600000, base = Date.UTC(2026, 11, 5, 12, 0, 0);
const it = (c, t, hoursAfter) => ({ c, i: "AAAAAAAAAAA", t, p: base + hoursAfter * H });
const items = [
  it("laliga", "VILLARREAL CF 3 - 1 REAL SOCIEDAD | RESUMEN LALIGA EA SPORTS", 3),
  it("laliga", "RAYO VALLECANO 2 - 1 LEVANTE UD | RESUMEN LALIGA EA SPORTS", 3),
  it("ad", "فروزينوني 4 - 4 إنتر | الجولة 14 - الدوري الإيطالي موسم 2026 - 2027", 3),
  it("ad", "الظفرة 0 - 1 بني ياس| الجولة 10 - دوري أدنوك للمحترفين موسم 2026 - 2027", 3),
  it("ad", "برنامج Full-Time | حلقة يوم 5 ديسمبر 2026", 3),
  it("seriea", "LAUTARO is BACK | Inter-Genoa 4-0 | Serie A Enilive 2026/27", 3),
  it("bein", "ملخص مباراة مانشستر سيتي وليفربول | الدوري الإنجليزي الممتاز", 3)
];
const M = (home, away, hs, as) => ({ home, away, hs, as, date: base });
let fail = 0;
const t = (name, ok) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + name); };
const r1 = KSHL.find(M("فياريال", "ريال سوسيداد", 3, 1), items, REV);
t("RESUMEN title matches as summary", !!r1.sum && /VILLARREAL/.test(r1.sum.t));
const r1b = KSHL.find(M("فياريال", "ريال سوسيداد", 2, 1), items, REV);
t("RESUMEN title with a different score is rejected", !r1b.sum && !r1b.goals);
const r2 = KSHL.find(M("فروزينوني", "إنتر", 4, 4), items, REV);
t("AD round+score title matches as summary", !!r2.sum && /فروزينوني/.test(r2.sum.t));
const r2b = KSHL.find(M("فروزينوني", "إنتر", 1, 0), items, REV);
t("AD round+score title with a different score is rejected", !r2b.sum && !r2b.goals);
const r3 = KSHL.find(M("الظفرة", "بني ياس", 0, 1), items, REV);
t("AD round+score title (Dhafra) matches", !!r3.sum);
const r4 = KSHL.find(M("برنامج", "Full-Time", 0, 0), items, REV);
t("AD show episode never matches", !r4.sum && !r4.goals);
const r5 = KSHL.find(M("إنتر", "جنوى", 4, 0), items, REV);
t("title with no highlight word and no round stays unmatched", !r5.sum && !r5.goals);
const r6 = KSHL.find(M("مانشستر سيتي", "ليفربول", 2, 1), items, REV);
t("existing keyword path still matches (goals title)", !!(r6.sum || r6.goals));
const r7 = KSHL.find({ ...M("فياريال", "ريال سوسيداد", 3, 1), date: base + 200 * H }, items, REV);
t("date window still enforced", !r7.sum);
if (fail) { console.error(fail + " failed"); process.exit(1); }
console.log("highlights matcher: all passed");
