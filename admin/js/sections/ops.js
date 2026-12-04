/* Platform group: performance, security, the simulation lab and settings. */

import { L } from "../i18n.js";

export const sections = [
  {
    id: "performance",
    head: {
      title: L("الأداء", "Performance"),
      desc: L(
        "مقاييس المستخدم الحقيقية وسرعة الصفحة، وميزانية الأصول. القياس تحت نفس ظروف الشبكة والجهاز.",
        "Real user metrics and page speed, plus the asset budget. Measured under the same network and device conditions."
      ),
      actions: []
    },
    contracts: ["performance.metrics"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("أكبر رسم للمحتوى", "Largest contentful paint"), unit: L("ثانية", "s"), tone: "green" },
          { label: L("استجابة التفاعل", "Interaction to next paint"), unit: L("مللي ثانية", "ms"), tone: "blue" },
          { label: L("إزاحة التصميم", "Cumulative layout shift"), unit: L("نقطة", "score"), tone: "gold" },
          { label: L("زمن أول بايت", "Time to first byte"), unit: L("مللي ثانية", "ms"), tone: "green" }
        ]
      },
      {
        type: "split",
        cols: 2,
        columns: [
          [{ type: "chart", title: L("زمن التحميل آخر 7 أيام", "Load time, last 7 days"), desc: L("موبايل", "Mobile"), label: L("لا توجد قياسات بعد", "No measurements yet") }],
          [{ type: "chart", title: L("حجم الأصول", "Asset weight"), desc: L("JS وCSS والصور", "JS, CSS and images"), label: L("لا توجد قياسات بعد", "No measurements yet") }]
        ]
      },
      {
        type: "table",
        title: L("ميزانية الأصول", "Asset budget"),
        desc: L("الحد الأقصى لكل ملف", "Ceiling per file"),
        icon: "zap",
        columns: [
          { label: L("الملف", "File") },
          { label: L("الحجم", "Size") },
          { label: L("الميزانية", "Budget") },
          { label: L("الحالة", "State") }
        ],
        rows: [],
        empty: L("لا توجد قياسات محمّلة", "No measurements loaded")
      },
      {
        type: "note",
        tone: "gold",
        icon: "info",
        text: L(
          "لا تُقبل نتيجة أداء بدون مقارنة قبل وبعد تحت نفس الظروف، وتكرار التشغيل. نجاح الاختبارات وحده ليس دليلًا.",
          "No performance result is accepted without a before-and-after comparison under the same conditions and repeated runs. Green checks alone are not proof."
        )
      }
    ]
  },

  {
    id: "security",
    head: {
      title: L("الأمان السيبراني", "Cybersecurity"),
      desc: L(
        "وضع الأمان: رؤوس الحماية، الحدود على الطلبات، فحص الأسرار، وفصل الصلاحيات — قراءة فقط من مسار Guardian.",
        "Security posture: protection headers, request limits, secret scanning and permission separation - read only from the Guardian workstream."
      ),
      actions: []
    },
    contracts: ["security.posture", "guardian.status"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("درجة الأمان", "Security score"), unit: L("/ 100", "/ 100"), tone: "green" },
          { label: L("فحوصات ناجحة", "Checks passing"), unit: L("فحص", "checks"), tone: "green" },
          { label: L("ملاحظات مفتوحة", "Open findings"), unit: L("ملاحظة", "findings"), tone: "gold" },
          { label: L("محاولات محجوبة", "Blocked attempts"), unit: L("محاولة", "attempts"), tone: "red" }
        ]
      },
      {
        type: "split",
        cols: 2,
        columns: [
          [{
            type: "statusList",
            title: L("الفحوصات", "Checks"),
            desc: L("من security/posture", "From security/posture"),
            icon: "shieldAlert",
            items: [
              { label: L("سياسة المحتوى CSP", "Content security policy"), desc: L("script-src 'self' على الموقع", "script-src 'self' on the site") },
              { label: L("حدود الطلبات", "Rate limits"), desc: L("على نقاط الإدارة والمصادر", "On admin and source endpoints") },
              { label: L("فحص الأسرار", "Secret scanning"), desc: L("لا مفاتيح في المستودع", "No keys in the repository") },
              { label: L("فصل الصلاحيات", "Permission separation"), desc: L("دور إداري موثق لكل عملية", "A verified admin role per action") },
              { label: L("حماية الصفحات", "Page protection"), desc: L("لا فهرسة للوحة الإدارة", "No indexing of the admin area") }
            ]
          }],
          [{
            type: "table",
            title: L("الملاحظات", "Findings"),
            desc: L("قراءة فقط", "Read only"),
            icon: "alert",
            columns: [
              { label: L("الملاحظة", "Finding") },
              { label: L("الخطورة", "Severity") },
              { label: L("الاكتشاف", "Detected") },
              { label: L("الحالة", "State") }
            ],
            rows: [],
            empty: L("لا توجد ملاحظات محمّلة", "No findings loaded")
          }]
        ]
      },
      {
        type: "note",
        tone: "red",
        icon: "key",
        text: L(
          "هذه الشاشة لا تعرض أي سر: لا مفاتيح API، لا رموز دخول، لا كلمات مرور. القيم الحساسة تبقى على الخادم فقط.",
          "This screen never shows a secret: no API keys, no tokens, no passwords. Sensitive values stay on the server only."
        )
      }
    ]
  },

  {
    id: "simulation",
    head: {
      title: L("مختبر المحاكاة والاختبارات", "Simulation lab and tests"),
      desc: L(
        "سيناريوهات جاهزة على بيانات معزولة: انقطاع مصدر، فشل تحقق، بيانات قديمة، طفرة نتائج. لا تمس بيانات المستخدمين.",
        "Ready scenarios on isolated data: a source outage, an auth failure, stale data, a score spike. They never touch user data."
      ),
      actions: [{ label: L("تشغيل سيناريو", "Run a scenario"), capability: "tests.run" }]
    },
    contracts: ["tests.runs", "tests.run"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("سيناريوهات", "Scenarios"), unit: L("سيناريو", "scenarios"), tone: "green" },
          { label: L("تشغيلات آخر 7 أيام", "Runs, last 7 days"), unit: L("تشغيل", "runs"), tone: "blue" },
          { label: L("نجحت", "Passed"), unit: L("تشغيل", "runs"), tone: "green" },
          { label: L("فشلت", "Failed"), unit: L("تشغيل", "runs"), tone: "red" }
        ]
      },
      {
        type: "grid",
        cols: 3,
        items: [
          {
            title: L("انقطاع مصدر", "Source outage"),
            desc: L("سقوط المصدر الأساسي وتحويل الطلب للبديل", "Primary source fails, traffic moves to the fallback"),
            icon: "database",
            body: [{ type: "note", icon: "info", text: L("يتحقق أن الموقع لا يعرض بيانات قديمة كأنها جديدة.", "Checks the site never presents stale data as fresh.") }]
          },
          {
            title: L("فشل تحقق المصدر", "Source auth failure"),
            desc: L("رد 401 من مصدر خارجي", "A 401 from an external source"),
            icon: "key",
            body: [{ type: "note", icon: "info", text: L("يتحقق أن الفشل يظهر كمصدر متوقف لا كصفر مباريات.", "Checks a failure reads as a down source, not zero matches.") }]
          },
          {
            title: L("طفرة نتائج", "Score spike"),
            desc: L("قفزة غير منطقية في النتيجة", "An implausible score jump"),
            icon: "ball",
            body: [{ type: "note", icon: "info", text: L("يتحقق أن الحماية تمنع نشر القفزة قبل التأكيد.", "Checks the guard blocks the jump before confirmation.") }]
          },
          {
            title: L("مباراة مؤجلة", "Postponed match"),
            desc: L("تغيير موعد قبل الانطلاق", "Kick-off moved before the whistle"),
            icon: "calendar",
            body: [{ type: "note", icon: "info", text: L("يتحقق من تحديث الموعد في كل الصفحات والأرشيف.", "Checks the new time lands on every page and the archive.") }]
          },
          {
            title: L("تعارض هوية", "Identity conflict"),
            desc: L("نفس الفريق باسمين", "The same team under two names"),
            icon: "layers",
            body: [{ type: "note", icon: "info", text: L("يتحقق أن الشعار والجدول يتبعان هوية واحدة.", "Checks logo and table follow one identity.") }]
          },
          {
            title: L("حمل زائد", "Traffic surge"),
            desc: L("ضغط مفاجئ على الصفحات", "A sudden spike on the pages"),
            icon: "zap",
            body: [{ type: "note", icon: "info", text: L("يتحقق من ثبات زمن الاستجابة تحت الضغط.", "Checks response time holds under load.") }]
          }
        ]
      },
      {
        type: "table",
        title: L("نتائج التشغيل", "Run results"),
        desc: L("السيناريو، البيئة، النتيجة", "Scenario, environment, result"),
        icon: "terminal",
        columns: [
          { label: L("السيناريو", "Scenario") },
          { label: L("البيئة", "Environment") },
          { label: L("بدأ", "Started") },
          { label: L("المدة", "Duration") },
          { label: L("النتيجة", "Result") }
        ],
        rows: [],
        empty: L("لا توجد تشغيلات محمّلة", "No runs loaded")
      }
    ]
  },

  {
    id: "settings",
    head: {
      title: L("إعدادات المنصة", "Platform settings"),
      desc: L(
        "هوية المنصة، اللغة الافتراضية، النطاق، وروابط الصفحات العامة. إعدادات النطاق تُعرض للقراءة فقط من هنا.",
        "Brand identity, default language, domain and public page links. Domain settings are read-only here."
      ),
      actions: [{ label: L("حفظ", "Save"), capability: "settings.update" }]
    },
    contracts: ["settings.get", "settings.update"],
    layout: [
      {
        type: "split",
        cols: 2,
        columns: [
          [{
            type: "kv",
            title: L("هوية المنصة", "Brand identity"),
            desc: L("قراءة فقط", "Read only"),
            icon: "shield",
            items: [
              { label: L("الاسم", "Name"), value: "KORASTINE · كورهسطين" },
              { label: L("المطوّر", "Developer"), value: "م / جورج نبيل" },
              { label: L("النطاق", "Domain"), value: "korastine.de5.net", mono: true },
              { label: L("الألوان", "Palette"), value: "green · navy · gold" },
              { label: L("اللغة الافتراضية", "Default language"), value: "ar · RTL" }
            ]
          }],
          [{
            type: "kv",
            title: L("النسخة الحالية", "Current build"),
            desc: L("من الواجهة نفسها", "From the interface itself"),
            icon: "code",
            items: [
              { label: L("الواجهة", "Interface"), value: "admin-ui v1", mono: true },
              { label: L("القناة", "Channel"), value: "preview", mono: true },
              { label: L("الفرع", "Branch"), value: "feature/admin-command-center", mono: true },
              { label: L("الدمج في main", "Merge to main"), value: "—" },
              { label: L("النشر على الموقع", "Deploy to the site"), value: "—" }
            ]
          }]
        ]
      },
      {
        type: "form",
        title: L("إعدادات عامة", "General settings"),
        desc: L("الحفظ يحتاج صلاحية من الخادم", "Saving needs a server-granted capability"),
        icon: "settings",
        fields: [
          { label: L("اللغة الافتراضية", "Default language") },
          { label: L("المنطقة الزمنية", "Timezone") },
          { label: L("عنوان الصفحة", "Page title"), span: true },
          { label: L("وصف الصفحة", "Page description"), span: true },
          { label: L("البريد الرسمي", "Official email") },
          { label: L("رابط صفحة الحقوق", "Rights page URL") }
        ],
        submit: { label: L("حفظ الإعدادات", "Save settings"), capability: "settings.update" }
      },
      {
        type: "flags",
        title: L("قيود ثابتة", "Fixed constraints"),
        desc: L("لا تُغيَّر من هذه الواجهة", "Never changed from this interface"),
        items: [
          { label: L("إعدادات النطاق", "Domain settings"), desc: L("تُدار خارج اللوحة", "Managed outside the panel") },
          { label: L("بيانات المستخدمين", "User data"), desc: L("لا حذف ولا تعديل جماعي", "No deletion and no bulk edit") },
          { label: L("شعارات الفرق الأصلية", "Original team logos"), desc: L("لا تُحذف ولا تُستبدل دون اعتماد", "Never deleted or replaced without approval") },
          { label: L("قاعدة البيانات", "Database"), desc: L("لا تعديل من الواجهة", "No edits from the interface") }
        ]
      }
    ]
  }
];
