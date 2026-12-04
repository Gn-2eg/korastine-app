/* Guardian group: Guardian 360 (owned by the other workstream), Guardian AI,
 * auto-repair and the emergency center.
 *
 * Guardian 360, storage, monitoring and security are built elsewhere. These
 * screens consume their contracts read-only and never edit their files, their
 * tables or the permissions system.
 */

import { L } from "../i18n.js";

export const sections = [
  {
    id: "guardian360",
    head: {
      title: L("Guardian 360", "Guardian 360"),
      desc: L(
        "مراقبة المنصة: التغطية، تأخر الإدخال، تعارضات الهوية، والحوادث المفتوحة — قراءة فقط من مسار Guardian.",
        "Platform monitoring: coverage, ingest lag, identity conflicts and open incidents - read-only from the Guardian workstream."
      ),
      actions: []
    },
    contracts: ["guardian.status", "guardian.coverage", "guardian.identities", "guardian.incidents"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("بطولات تحت المراقبة", "Competitions monitored"), unit: L("بطولة", "comps"), tone: "green" },
          { label: L("مصادر تحت المراقبة", "Sources monitored"), unit: L("مصدر", "sources"), tone: "green" },
          { label: L("تأخر الإدخال", "Ingest lag"), unit: L("ثانية", "s"), tone: "gold" },
          { label: L("حوادث مفتوحة", "Open incidents"), unit: L("حادث", "open"), tone: "red" }
        ]
      },
      {
        type: "split",
        cols: 2,
        columns: [
          [{
            type: "statusList",
            title: L("حالة المراقبة", "Watchdog state"),
            desc: L("من guardian/status", "From guardian/status"),
            icon: "shield",
            items: [
              { label: L("المراقب الدوري", "Periodic watchdog"), desc: L("يقرأ من جدولته الخاصة", "Reads from its own schedule") },
              { label: L("استقبال البيانات", "Secure ingest"), desc: L("مسار الإدخال المؤمَّن", "The secured ingest path") },
              { label: L("مخزن الحوادث", "Incident store"), desc: L("Supabase — مسار عمل منفصل", "Supabase - separate workstream") },
              { label: L("كشف التعارضات", "Conflict detection"), desc: L("هوية الفرق والمباريات", "Team and fixture identity") }
            ]
          }],
          [{
            type: "table",
            title: L("تعارضات الهوية", "Identity conflicts"),
            desc: L("أسماء فرق أو مباريات متعارضة", "Conflicting team or fixture identities"),
            icon: "layers",
            columns: [
              { label: L("البطولة", "Competition") },
              { label: L("الاسم الأول", "Name A") },
              { label: L("الاسم الثاني", "Name B") },
              { label: L("المصدر", "Source") },
              { label: L("الحالة", "State") }
            ],
            rows: [],
            empty: L("لا توجد تعارضات محمّلة", "No conflicts loaded")
          }]
        ]
      },
      {
        type: "table",
        title: L("حوادث Guardian", "Guardian incidents"),
        desc: L("قراءة فقط — لا تُعدّل من هنا", "Read-only - never edited here"),
        icon: "shieldAlert",
        columns: [
          { label: L("الوقت", "Time") },
          { label: L("النوع", "Kind") },
          { label: L("المصدر", "Source") },
          { label: L("الخطورة", "Severity") },
          { label: L("الحالة", "State") }
        ],
        rows: [],
        empty: L("لا توجد حوادث محمّلة", "No incidents loaded")
      }
    ]
  },

  {
    id: "guardianAi",
    head: {
      title: L("Guardian AI", "Guardian AI"),
      desc: L(
        "مساعد تشغيلي يقرأ حالة المنصة ويشرح ما حدث. لا ينفّذ إجراءً بنفسه: يقترح، والقرار يبقى لبشر.",
        "An operations assistant that reads platform state and explains what happened. It never acts on its own: it proposes, and a person decides."
      ),
      actions: []
    },
    contracts: ["guardian.ai.threads", "guardian.ai.ask"],
    layout: [
      {
        type: "split",
        cols: 3,
        columns: [
          [{
            type: "chat",
            title: L("محادثة", "Conversation"),
            desc: L("إرسال السؤال يحتاج صلاحية من الخادم", "Asking needs a server-granted capability"),
            emptyDesc: L("لا توجد محادثات محمّلة بعد", "No conversations loaded yet"),
            prompts: [
              L("لماذا تأخر تحديث نتائج الأمس؟", "Why were yesterday's scores late?"),
              L("أي مصدر فشل أكثر هذا الأسبوع؟", "Which source failed most this week?"),
              L("ما أسوأ 5 صفحات في الأداء؟", "What are the 5 slowest pages?"),
              L("هل يوجد تعارض في أسماء الفرق؟", "Are there team-name conflicts?")
            ],
            submit: { label: L("إرسال", "Send"), capability: "guardian.ai.ask" }
          }],
          [
            {
              type: "statusList",
              title: L("مصادر المعرفة", "Knowledge sources"),
              desc: L("ما يقرأه المساعد", "What the assistant reads"),
              icon: "database",
              items: [
                { label: L("سجل الحوادث", "Incident log"), desc: L("من Guardian", "From Guardian") },
                { label: L("نتائج الاختبارات", "Test runs"), desc: L("من مختبر المحاكاة", "From the simulation lab") },
                { label: L("قياسات الأداء", "Performance metrics"), desc: L("من قسم الأداء", "From the performance section") },
                { label: L("سجل العمليات", "Audit log"), desc: L("قراءة فقط", "Read only") }
              ]
            },
            {
              type: "note",
              tone: "gold",
              icon: "shield",
              text: L(
                "حدود صارمة: لا وصول لقاعدة البيانات، لا تعديل ملفات، لا تغيير صلاحيات. أي إجراء يقترحه يظهر كزر مقفل حتى يعتمده إنسان.",
                "Hard limits: no database access, no file edits, no permission changes. Any action it proposes appears as a locked button until a person approves it."
              )
            }
          ]
        ]
      }
    ]
  },

  {
    id: "autoRepair",
    head: {
      title: L("مركز الإصلاح التلقائي", "Auto-repair center"),
      desc: L(
        "إصلاحات محدودة ومكتوبة مسبقًا لمشاكل معروفة. لا يمس قاعدة البيانات ولا يحذف بيانات أو شعارات أصلية.",
        "Bounded, pre-written repairs for known problems. It never touches the database and never deletes user, match or original logo data."
      ),
      actions: [{ label: L("تشغيل إصلاح", "Run a repair"), capability: "repair.run" }]
    },
    contracts: ["repair.jobs", "repair.run"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("في الانتظار", "Queued"), unit: L("مهمة", "jobs"), tone: "gold" },
          { label: L("نجحت آخر 7 أيام", "Succeeded, 7d"), unit: L("مهمة", "jobs"), tone: "green" },
          { label: L("فشلت آخر 7 أيام", "Failed, 7d"), unit: L("مهمة", "jobs"), tone: "red" },
          { label: L("إصلاحات معتمدة", "Approved runbooks"), unit: L("إصلاح", "runbooks"), tone: "blue" }
        ]
      },
      {
        type: "table",
        title: L("مهام الإصلاح", "Repair jobs"),
        desc: L("كل مهمة مرتبطة بحادث", "Every job is tied to an incident"),
        icon: "wrench",
        columns: [
          { label: L("المهمة", "Job") },
          { label: L("الحادث", "Incident") },
          { label: L("الإصلاح", "Runbook") },
          { label: L("بدأت", "Started") },
          { label: L("الحالة", "State") },
          { label: L("النتيجة", "Result") }
        ],
        rows: [],
        empty: L("لا توجد مهام إصلاح محمّلة", "No repair jobs loaded")
      },
      {
        type: "flags",
        title: L("سياسات الأمان", "Safety policy"),
        desc: L("ثابتة، ولا تُغيَّر من الواجهة", "Fixed, and never changed from the interface"),
        items: [
          { label: L("منع تعديل قاعدة البيانات", "No database writes"), desc: L("أي إصلاح يمس الجداول مرفوض", "Any repair touching tables is refused") },
          { label: L("منع حذف البيانات", "No data deletion"), desc: L("لا حذف لمستخدمين أو مباريات أو شعارات أصلية", "No deleting users, matches or original logos") },
          { label: L("العمل على فرع منفصل", "Separate branch only"), desc: L("لا دمج ولا نشر تلقائي", "No merge and no automatic deploy") },
          { label: L("إثبات قبل الاعتماد", "Proof before approval"), desc: L("قياسات قبل وبعد تحت نفس الظروف", "Before and after measurements under the same conditions") }
        ]
      }
    ]
  },

  {
    id: "emergency",
    head: {
      title: L("مركز الطوارئ", "Emergency center"),
      desc: L(
        "مفاتيح إيقاف سريعة وتواصل جماعي عند عطل واسع. كل مفتاح يحتاج صلاحية موثقة وتسجيلًا في سجل العمليات.",
        "Fast kill switches and a broadcast channel for a wide outage. Every switch needs a verified capability and an audit entry."
      ),
      actions: [{ label: L("تفعيل مفتاح", "Engage a switch"), capability: "emergency.engage" }]
    },
    contracts: ["emergency.state", "emergency.engage"],
    layout: [
      {
        type: "note",
        tone: "red",
        icon: "siren",
        title: L("منطقة عالية الأثر", "High-impact area"),
        text: L(
          "أي مفتاح هنا يوقف جزءًا من الموقع للجميع. لا يُفعَّل مفتاح قبل تأمينه على الخادم بصلاحية موثقة وتسجيل كامل.",
          "Any switch here stops part of the site for everyone. No switch is engaged before it is secured server-side with a verified capability and full logging."
        )
      },
      {
        type: "flags",
        title: L("مفاتيح الإيقاف", "Kill switches"),
        desc: L("كلها مقفلة الآن", "All locked for now"),
        items: [
          { label: L("إيقاف التحديث التلقائي للنتائج", "Stop automatic score updates"), desc: L("يُبقي آخر بيانات مؤكدة ظاهرة", "Keeps the last confirmed data visible") },
          { label: L("إيقاف المباشر", "Pause live refresh"), desc: L("يوقف التحديث كل 4 ثوانٍ", "Stops the 4s refresh") },
          { label: L("إيقاف التوقعات", "Pause predictions"), desc: L("يمنع احتساب نقاط جديدة", "Blocks new point settlements") },
          { label: L("وضع القراءة فقط", "Read-only mode"), desc: L("يمنع كل كتابة على الموقع", "Blocks every write on the site") },
          { label: L("إيقاف الإشعارات", "Silence notifications"), desc: L("يمنع إرسال إشعارات الأهداف", "Stops goal notifications") }
        ]
      },
      {
        type: "form",
        title: L("رسالة طوارئ", "Emergency message"),
        desc: L("تظهر أعلى الموقع للجميع", "Shown at the top of the site for everyone"),
        icon: "megaphone",
        fields: [
          { label: L("العنوان", "Title"), span: true },
          { label: L("النص", "Body"), span: true },
          { label: L("مدة العرض بالدقائق", "Duration in minutes") },
          { label: L("المستوى", "Level") }
        ],
        submit: { label: L("نشر الرسالة", "Publish message"), capability: "emergency.engage" }
      },
      {
        type: "table",
        title: L("سجل الطوارئ", "Emergency log"),
        desc: L("غير قابل للتعديل", "Immutable"),
        icon: "list",
        columns: [
          { label: L("الوقت", "Time") },
          { label: L("المفتاح", "Switch") },
          { label: L("بواسطة", "By") },
          { label: L("المدة", "Duration") },
          { label: L("الحالة", "State") }
        ],
        rows: [],
        empty: L("لا توجد عمليات طوارئ مسجلة", "No emergency actions recorded")
      }
    ]
  }
];
