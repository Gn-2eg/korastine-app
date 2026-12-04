/* Dashboard: the platform at a glance.
 *
 * Every panel is a real panel with a real heading; the values are absent on
 * purpose. Nothing on this screen is a placeholder number dressed up as data.
 */

import { L } from "../i18n.js";

export const sections = [
  {
    id: "dashboard",
    head: {
      title: L("لوحة القيادة", "Dashboard"),
      desc: L(
        "حالة المنصة الآن: صحة الخدمات، طزاجة البيانات، المباريات المباشرة، والتنبيهات المفتوحة.",
        "Platform state now: service health, data freshness, live matches and open alerts."
      ),
      actions: [{ label: L("تحديث", "Refresh"), read: true, contract: "health.overview" }]
    },
    contracts: ["session.get", "health.overview", "health.services", "health.incidents", "live.feed"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("صحة المنصة", "Platform health"), unit: L("/ 100", "/ 100"), tone: "green" },
          { label: L("مباريات مباشرة الآن", "Live matches now"), unit: L("مباراة", "matches"), tone: "green" },
          { label: L("طزاجة البيانات", "Data freshness"), unit: L("دقيقة", "min"), tone: "gold" },
          { label: L("نسبة الأخطاء 24 ساعة", "Error rate 24h"), unit: L("%", "%"), tone: "red" }
        ]
      },
      {
        type: "split",
        cols: 3,
        columns: [
          [{ type: "gauge", title: L("مؤشر صحة المنصة", "Platform health"), label: L("النتيجة الإجمالية", "Overall score"), hint: L("من الخدمات والبيانات والمباشر", "From services, data and live") }],
          [{
            type: "statusList",
            title: L("حالة الخدمات", "Service status"),
            desc: L("كل خدمة تُقرأ من نقطة ربط مستقلة", "Each service reads from its own contract"),
            icon: "server",
            items: [
              { label: L("واجهة الموقع", "Public site"), desc: L("index.html وapp.js", "index.html and app.js") },
              { label: L("تحديث النتائج", "Scoreboards"), desc: L("scoreboards/ وscoreboards-slim/", "scoreboards/ and scoreboards-slim/") },
              { label: L("المباريات المباشرة", "Live refresh"), desc: L("تحديث كل 4 ثوانٍ للمباريات المؤهلة", "4s refresh for eligible matches") },
              { label: L("تسجيل الدخول", "Authentication"), desc: L("Google والبريد", "Google and email") },
              { label: L("التخزين", "Storage"), desc: L("Guardian 360 — مسار عمل منفصل", "Guardian 360 - separate workstream") },
              { label: L("المراقبة", "Monitoring"), desc: L("Guardian 360 — مسار عمل منفصل", "Guardian 360 - separate workstream") }
            ]
          }],
          [{ type: "chart", title: L("الطلبات آخر 24 ساعة", "Requests, last 24h"), desc: L("قراءة فقط", "Read only"), label: L("لا توجد قياسات بعد", "No measurements yet") }]
        ]
      },
      {
        type: "grid",
        cols: 2,
        items: [
          {
            type: "table",
            title: L("أحدث الحوادث", "Recent incidents"),
            desc: L("من سجل الحوادث", "From the incident log"),
            icon: "alert",
            columns: [
              { label: L("الوقت", "Time") },
              { label: L("الخدمة", "Service") },
              { label: L("الخطورة", "Severity") },
              { label: L("الحالة", "State") }
            ],
            rows: [],
            empty: L("لا توجد حوادث محمّلة", "No incidents loaded")
          },
          {
            title: L("إجراءات سريعة", "Quick actions"),
            desc: L("كل إجراء يحتاج صلاحية من الخادم", "Every action needs a server-granted capability"),
            icon: "zap",
            badge: { label: L("مقفلة", "Locked"), tone: "gold", icon: "lock" },
            body: [
              {
                type: "note",
                tone: "gold",
                icon: "lock",
                text: L(
                  "الأزرار هنا تعمل فقط بعد أن يمنح الخادم الصلاحية. لا يوجد إجراء إداري من الواجهة وحدها.",
                  "These buttons work only after the server grants the capability. No admin action exists in the interface alone."
                )
              }
            ]
          }
        ]
      },
      {
        type: "note",
        icon: "info",
        text: L(
          "كل بطاقة في هذه اللوحة مرتبطة بنقطة ربط واحدة معروضة أسفل الصفحة. عند ربط نقطة، تظهر بياناتها هنا مباشرة دون تغيير التصميم.",
          "Every card on this board is tied to one integration point listed at the bottom of the page. When a point is connected, its data appears here without any layout change."
        )
      }
    ]
  }
];
