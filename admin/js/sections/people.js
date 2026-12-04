/* People group: user accounts and technical support. */

import { L } from "../i18n.js";

export const sections = [
  {
    id: "users",
    head: {
      title: L("إدارة المستخدمين", "User management"),
      desc: L(
        "الحسابات، طريقة الدخول، المفضلة، ونقاط التوقعات. لا تُعدّل بيانات حساب قبل تأكيد الهوية على الخادم.",
        "Accounts, sign-in method, favourites and prediction points. No account data is edited before identity is confirmed server-side."
      ),
      actions: [{ label: L("تعديل حساب", "Edit an account"), capability: "users.update" }]
    },
    contracts: ["users.list", "users.update"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("إجمالي الحسابات", "Total accounts"), unit: L("حساب", "accounts"), tone: "green" },
          { label: L("جديد آخر 7 أيام", "New, last 7 days"), unit: L("حساب", "accounts"), tone: "blue" },
          { label: L("دخول بجوجل", "Google sign-in"), unit: L("%", "%"), tone: "gold" },
          { label: L("حسابات موقوفة", "Suspended accounts"), unit: L("حساب", "accounts"), tone: "red" }
        ]
      },
      {
        type: "form",
        title: L("بحث", "Search"),
        desc: L("قراءة فقط", "Read only"),
        icon: "search",
        fields: [
          { label: L("الاسم أو البريد", "Name or email") },
          { label: L("طريقة الدخول", "Sign-in method") },
          { label: L("الحالة", "State") },
          { label: L("تاريخ التسجيل", "Signed up") }
        ],
        submit: { label: L("بحث", "Search"), read: true, contract: "users.list" }
      },
      {
        type: "table",
        title: L("الحسابات", "Accounts"),
        desc: L("الأحدث أولًا", "Newest first"),
        icon: "users",
        columns: [
          { label: L("الاسم", "Name") },
          { label: L("البريد", "Email") },
          { label: L("الدخول", "Sign-in") },
          { label: L("التسجيل", "Joined") },
          { label: L("نقاط التوقعات", "Prediction points") },
          { label: L("الحالة", "State") }
        ],
        rows: [],
        empty: L("لا توجد حسابات محمّلة", "No accounts loaded")
      },
      {
        type: "note",
        tone: "gold",
        icon: "key",
        text: L(
          "لا تُعرض كلمات المرور أو رموز الدخول هنا إطلاقًا. الإيقاف أو الحذف يحتاج صلاحية موثقة وسببًا مسجلًا.",
          "Passwords and sign-in tokens are never shown here. Suspending or deleting an account needs a verified capability and a recorded reason."
        )
      }
    ]
  },

  {
    id: "support",
    head: {
      title: L("الدعم الفني", "Technical support"),
      desc: L(
        "تذاكر المستخدمين، الردود المحفوظة، وزمن أول رد. الرد يخرج باسم المنصة ويحتاج صلاحية.",
        "User tickets, canned replies and first-response time. A reply goes out as the platform and needs a capability."
      ),
      actions: [{ label: L("الرد على تذكرة", "Reply to a ticket"), capability: "support.reply" }]
    },
    contracts: ["support.tickets", "support.reply"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("تذاكر مفتوحة", "Open tickets"), unit: L("تذكرة", "tickets"), tone: "gold" },
          { label: L("متوسط أول رد", "Avg first reply"), unit: L("ساعة", "h"), tone: "blue" },
          { label: L("مغلقة هذا الأسبوع", "Closed this week"), unit: L("تذكرة", "tickets"), tone: "green" },
          { label: L("متأخرة", "Overdue"), unit: L("تذكرة", "tickets"), tone: "red" }
        ]
      },
      {
        type: "table",
        title: L("التذاكر", "Tickets"),
        desc: L("الأقدم أولًا", "Oldest first"),
        icon: "lifebuoy",
        columns: [
          { label: L("الرقم", "ID") },
          { label: L("الموضوع", "Subject") },
          { label: L("المستخدم", "User") },
          { label: L("فتحت", "Opened") },
          { label: L("الأولوية", "Priority") },
          { label: L("الحالة", "State") }
        ],
        rows: [],
        empty: L("لا توجد تذاكر محمّلة", "No tickets loaded")
      },
      {
        type: "form",
        title: L("رد", "Reply"),
        desc: L("يُرسل باسم المنصة بعد الاعتماد", "Sent as the platform once approved"),
        icon: "headset",
        fields: [
          { label: L("التذكرة", "Ticket") },
          { label: L("قالب الرد", "Canned reply") },
          { label: L("نص الرد", "Reply body"), span: true }
        ],
        submit: { label: L("إرسال الرد", "Send reply"), capability: "support.reply" }
      }
    ]
  }
];
