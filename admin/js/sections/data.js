/* Data group: sources, backups and the audit trail, scheduling and flags. */

import { L } from "../i18n.js";

export const sections = [
  {
    id: "sources",
    head: {
      title: L("مصادر البيانات", "Data sources"),
      desc: L(
        "كل مصدر بحالته وأولويته ووقت آخر جلب ناجح. الدمج متعدد المصادر لا يعتمد على مصدر واحد.",
        "Every source with its state, priority and last successful fetch. The multi-source merge never depends on a single source."
      ),
      actions: [{ label: L("تعديل مصدر", "Edit a source"), capability: "sources.update" }]
    },
    contracts: ["sources.list", "sources.update", "health.services"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("مصادر مربوطة", "Connected sources"), unit: L("مصدر", "sources"), tone: "green" },
          { label: L("مصادر متوقفة", "Down sources"), unit: L("مصدر", "sources"), tone: "red" },
          { label: L("آخر جلب ناجح", "Last successful fetch"), unit: L("دقيقة", "min"), tone: "gold" },
          { label: L("تغطية البطولات", "Competition coverage"), unit: L("بطولة", "comps"), tone: "blue" }
        ]
      },
      {
        type: "table",
        title: L("المصادر", "Sources"),
        desc: L("الاسم، النوع، الأولوية، الحالة", "Name, kind, priority, state"),
        icon: "database",
        columns: [
          { label: L("المصدر", "Source") },
          { label: L("النوع", "Kind") },
          { label: L("الأولوية", "Priority") },
          { label: L("آخر جلب", "Last fetch") },
          { label: L("نجاح", "Success") },
          { label: L("الحالة", "State") }
        ],
        rows: [],
        empty: L("لا توجد مصادر محمّلة", "No sources loaded")
      },
      {
        type: "split",
        cols: 2,
        columns: [
          [{
            type: "statusList",
            title: L("قواعد الدمج", "Merge rules"),
            desc: L("ثابتة على الخادم", "Fixed on the server"),
            icon: "layers",
            items: [
              { label: L("مصدر أساسي", "Primary source"), desc: L("يُقرأ أولًا لكل بطولة", "Read first per competition") },
              { label: L("مصدر بديل", "Fallback source"), desc: L("يعمل عند فشل الأساسي", "Takes over when the primary fails") },
              { label: L("رفض البيانات القديمة", "Reject stale data"), desc: L("لا يُعرض قديم كأنه جديد", "Stale is never shown as fresh") },
              { label: L("منع التكرار", "Deduplication"), desc: L("مفتاح هوية لكل مباراة", "One identity key per match") }
            ]
          }],
          [{
            type: "note",
            tone: "gold",
            icon: "key",
            text: L(
              "مفاتيح الوصول للمصادر تبقى على الخادم فقط. لا تُكتب في الواجهة ولا في المستودع ولا تظهر في أي سجل.",
              "Source access keys stay on the server only. They are never written into the interface, the repository or any log."
            )
          }]
        ]
      }
    ]
  },

  {
    id: "backups",
    head: {
      title: L("النسخ الاحتياطية وسجل العمليات", "Backups and audit log"),
      desc: L(
        "نسخة قبل كل تغيير، ونقطة استرجاع معروفة، وسجل عمليات غير قابل للتعديل.",
        "A backup before every change, a known restore point, and an audit trail that cannot be edited."
      ),
      actions: [{ label: L("نسخة احتياطية", "New backup"), capability: "backups.create" }]
    },
    contracts: ["backups.list", "backups.create", "audit.list"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("نسخ محفوظة", "Stored backups"), unit: L("نسخة", "backups"), tone: "green" },
          { label: L("آخر نسخة", "Latest backup"), unit: L("ساعة", "h"), tone: "blue" },
          { label: L("نقاط استرجاع", "Restore points"), unit: L("نقطة", "points"), tone: "gold" },
          { label: L("عمليات مسجلة اليوم", "Actions logged today"), unit: L("عملية", "actions"), tone: "green" }
        ]
      },
      {
        type: "table",
        title: L("النسخ", "Backups"),
        desc: L("الوقت، النوع، الحجم، الحالة", "Time, kind, size, state"),
        icon: "layers",
        columns: [
          { label: L("الوقت", "Time") },
          { label: L("النوع", "Kind") },
          { label: L("الفرع", "Branch") },
          { label: L("الحجم", "Size") },
          { label: L("الحالة", "State") }
        ],
        rows: [],
        empty: L("لا توجد نسخ محمّلة", "No backups loaded")
      },
      {
        type: "table",
        title: L("سجل العمليات", "Audit log"),
        desc: L("غير قابل للتعديل أو الحذف", "Immutable and undeletable"),
        icon: "list",
        columns: [
          { label: L("الوقت", "Time") },
          { label: L("من", "Actor") },
          { label: L("العملية", "Action") },
          { label: L("الهدف", "Target") },
          { label: L("النتيجة", "Result") }
        ],
        rows: [],
        empty: L("لا توجد عمليات مسجلة", "No actions recorded")
      },
      {
        type: "note",
        tone: "gold",
        icon: "shield",
        text: L(
          "قبل أي تغيير على المستودع: فرع نسخة احتياطية بنقطة استرجاع، ثم فرع عمل منفصل. لا reset ولا force push ولا إعادة كتابة للتاريخ.",
          "Before any repository change: a backup branch with a restore point, then a separate working branch. No reset, no force push, no history rewrite."
        )
      }
    ]
  },

  {
    id: "scheduling",
    head: {
      title: L("جدولة المهام والمزايا", "Scheduling and feature flags"),
      desc: L(
        "المهام المجدولة التي تحدّث البيانات، ومفاتيح المزايا التي تُشغّل جزءًا من الموقع لمجموعة محددة.",
        "Scheduled data jobs, and feature flags that turn part of the site on for a limited group."
      ),
      actions: [{ label: L("تعديل جدولة", "Edit a schedule"), capability: "schedules.update" }]
    },
    contracts: ["schedules.list", "schedules.update", "flags.list", "flags.update"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("مهام مجدولة", "Scheduled jobs"), unit: L("مهمة", "jobs"), tone: "green" },
          { label: L("نجحت آخر 24 ساعة", "Succeeded, 24h"), unit: L("مهمة", "jobs"), tone: "green" },
          { label: L("فشلت آخر 24 ساعة", "Failed, 24h"), unit: L("مهمة", "jobs"), tone: "red" },
          { label: L("مزايا مفعّلة", "Active flags"), unit: L("ميزة", "flags"), tone: "gold" }
        ]
      },
      {
        type: "table",
        title: L("المهام", "Jobs"),
        desc: L("الجدولة، آخر تشغيل، النتيجة", "Schedule, last run, result"),
        icon: "clock",
        columns: [
          { label: L("المهمة", "Job") },
          { label: L("الجدولة", "Schedule") },
          { label: L("آخر تشغيل", "Last run") },
          { label: L("المدة", "Duration") },
          { label: L("الحالة", "State") }
        ],
        rows: [],
        empty: L("لا توجد مهام محمّلة", "No jobs loaded")
      },
      {
        type: "flags",
        title: L("مفاتيح المزايا", "Feature flags"),
        desc: L("التفعيل يحتاج صلاحية من الخادم", "Enabling needs a server-granted capability"),
        items: [
          { label: L("المباريات المباشرة", "Live matches"), desc: L("تحديث كل 4 ثوانٍ", "4-second refresh") },
          { label: L("التوقعات", "Predictions"), desc: L("النقاط ولوحة المتصدرين", "Points and leaderboard") },
          { label: L("الملخصات", "Highlights"), desc: L("قسم الملخصات المنفصل", "The separate highlights section") },
          { label: L("المشاهدة", "Streaming"), desc: L("للمصادر المرخّصة فقط", "Licensed sources only") },
          { label: L("إشعارات الأهداف", "Goal notifications"), desc: L("الصوت والاهتزاز", "Sound and haptics") }
        ]
      }
    ]
  }
];
