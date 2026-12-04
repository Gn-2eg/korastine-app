/* Growth group: notifications, analytics, ads, predictions, streaming. */

import { L } from "../i18n.js";

export const sections = [
  {
    id: "notifications",
    head: {
      title: L("الإشعارات", "Notifications"),
      desc: L(
        "إشعارات الأهداف والمباريات والرسائل العامة. لا يُرسل إشعار لجمهور قبل مراجعته على الخادم.",
        "Goal, match and announcement notifications. No notification reaches an audience before server-side review."
      ),
      actions: [{ label: L("إرسال إشعار", "Send a notification"), capability: "notifications.send" }]
    },
    contracts: ["notifications.list", "notifications.send"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("أُرسل هذا الأسبوع", "Sent this week"), unit: L("إشعار", "sent"), tone: "green" },
          { label: L("مجدول", "Scheduled"), unit: L("إشعار", "queued"), tone: "gold" },
          { label: L("نسبة الفتح", "Open rate"), unit: L("%", "%"), tone: "blue" },
          { label: L("فشل الإرسال", "Failed"), unit: L("إشعار", "failed"), tone: "red" }
        ]
      },
      {
        type: "form",
        title: L("إشعار جديد", "New notification"),
        desc: L("يحتاج صلاحية ومراجعة نص", "Needs a capability and a text review"),
        icon: "bell",
        fields: [
          { label: L("العنوان", "Title") },
          { label: L("النوع", "Kind") },
          { label: L("النص", "Body"), span: true },
          { label: L("الجمهور", "Audience") },
          { label: L("الموعد", "When") }
        ],
        submit: { label: L("إرسال", "Send"), capability: "notifications.send" }
      },
      {
        type: "table",
        title: L("الإشعارات", "Notifications"),
        desc: L("الأحدث أولًا", "Newest first"),
        icon: "list",
        columns: [
          { label: L("العنوان", "Title") },
          { label: L("النوع", "Kind") },
          { label: L("الجمهور", "Audience") },
          { label: L("أُرسل", "Sent") },
          { label: L("الفتح", "Opened") },
          { label: L("الحالة", "State") }
        ],
        rows: [],
        empty: L("لا توجد إشعارات محمّلة", "No notifications loaded")
      }
    ]
  },

  {
    id: "analytics",
    head: {
      title: L("التحليلات", "Analytics"),
      desc: L(
        "الزيارات، الصفحات الأكثر قراءة، سلوك التثبيت، ومعدل الارتداد — قراءة فقط من نقطة تحليلات واحدة.",
        "Visits, most-read pages, install behaviour and bounce rate - read-only from a single analytics contract."
      ),
      actions: []
    },
    contracts: ["analytics.overview"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("زيارات اليوم", "Visits today"), unit: L("زيارة", "visits"), tone: "green" },
          { label: L("مستخدمون فريدون", "Unique visitors"), unit: L("مستخدم", "users"), tone: "blue" },
          { label: L("معدل الارتداد", "Bounce rate"), unit: L("%", "%"), tone: "gold" },
          { label: L("تثبيت التطبيق", "App installs"), unit: L("تثبيت", "installs"), tone: "green" }
        ]
      },
      {
        type: "split",
        cols: 2,
        columns: [
          [{ type: "chart", title: L("الزيارات آخر 7 أيام", "Visits, last 7 days"), desc: L("من analytics/overview", "From analytics/overview"), label: L("لا توجد قياسات بعد", "No measurements yet") }],
          [{ type: "chart", title: L("الزيارات حسب الجهاز", "Visits by device"), desc: L("موبايل وكمبيوتر", "Mobile and desktop"), label: L("لا توجد قياسات بعد", "No measurements yet") }]
        ]
      },
      {
        type: "table",
        title: L("أكثر الصفحات قراءة", "Most-read pages"),
        desc: L("آخر 7 أيام", "Last 7 days"),
        icon: "chart",
        columns: [
          { label: L("الصفحة", "Page") },
          { label: L("الزيارات", "Visits") },
          { label: L("متوسط الوقت", "Avg time") },
          { label: L("الارتداد", "Bounce") }
        ],
        rows: [],
        empty: L("لا توجد بيانات محمّلة", "No data loaded")
      }
    ]
  },

  {
    id: "ads",
    head: {
      title: L("الإعلانات", "Ads"),
      desc: L(
        "المواضع الإعلانية وحالتها. لا يُفعَّل موضع قبل مراجعة تأثيره على سرعة الصفحة.",
        "Ad placements and their state. No placement goes live before its effect on page speed is reviewed."
      ),
      actions: [{ label: L("تعديل إعلان", "Edit an ad"), capability: "ads.update" }]
    },
    contracts: ["ads.list", "ads.update"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("مواضع نشطة", "Active placements"), unit: L("موضع", "slots"), tone: "green" },
          { label: L("ظهور", "Impressions"), unit: L("مرة", "views"), tone: "blue" },
          { label: L("نسبة النقر", "Click rate"), unit: L("%", "%"), tone: "gold" },
          { label: L("أثر على السرعة", "Speed impact"), unit: L("نقطة", "pts"), tone: "red" }
        ]
      },
      {
        type: "table",
        title: L("المواضع", "Placements"),
        desc: L("المكان، الحجم، الحالة", "Placement, size, state"),
        icon: "megaphone",
        columns: [
          { label: L("الموضع", "Placement") },
          { label: L("الصفحة", "Page") },
          { label: L("المقاس", "Size") },
          { label: L("الحالة", "State") },
          { label: L("أثر السرعة", "Speed impact") }
        ],
        rows: [],
        empty: L("لا توجد مواضع محمّلة", "No placements loaded")
      },
      {
        type: "note",
        tone: "gold",
        icon: "zap",
        text: L(
          "قاعدة ثابتة: أي موضع يزيد زمن التحميل على الحد المتفق عليه يبقى متوقفًا، حتى لو زاد العائد.",
          "Fixed rule: any placement that pushes load time past the agreed budget stays off, even if it pays more."
        )
      }
    ]
  },

  {
    id: "predictions",
    head: {
      title: L("التوقعات", "Predictions"),
      desc: L(
        "الجولات، نقاط XP، لوحة المتصدرين، والحماية من احتساب النقاط مرتين.",
        "Rounds, XP points, the leaderboard, and duplicate-points protection."
      ),
      actions: [{ label: L("احتساب جولة", "Settle a round"), capability: "predictions.settle" }]
    },
    contracts: ["predictions.summary", "predictions.settle"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("جولات مفتوحة", "Open rounds"), unit: L("جولة", "rounds"), tone: "green" },
          { label: L("مشاركون", "Participants"), unit: L("مستخدم", "users"), tone: "blue" },
          { label: L("نقاط موزعة", "Points awarded"), unit: L("XP", "XP"), tone: "gold" },
          { label: L("توقعات معلّقة", "Pending predictions"), unit: L("توقع", "picks"), tone: "red" }
        ]
      },
      {
        type: "split",
        cols: 2,
        columns: [
          [{
            type: "table",
            title: L("لوحة المتصدرين", "Leaderboard"),
            desc: L("آخر جولة", "Latest round"),
            icon: "trophy",
            columns: [
              { label: L("الترتيب", "Rank") },
              { label: L("المستخدم", "User") },
              { label: L("النقاط", "Points") },
              { label: L("التوقعات", "Picks") }
            ],
            rows: [],
            empty: L("لا توجد نتائج محمّلة", "No results loaded")
          }],
          [{
            type: "form",
            title: L("احتساب نقاط", "Settle points"),
            desc: L("لا تُحتسب نقاط مرتين لنفس المباراة", "No match is settled twice"),
            icon: "sparkles",
            fields: [
              { label: L("الجولة", "Round") },
              { label: L("المباراة", "Match") },
              { label: L("طريقة الاحتساب", "Settlement rule"), span: true }
            ],
            submit: { label: L("احتساب", "Settle"), capability: "predictions.settle" }
          }]
        ]
      },
      {
        type: "note",
        tone: "green",
        icon: "check",
        text: L(
          "حماية النقاط المكررة تعمل على الخادم بمفتاح فريد لكل مباراة ومستخدم، وليست قاعدة في الواجهة.",
          "Duplicate-points protection runs on the server with a unique key per match and user; it is not an interface rule."
        )
      }
    ]
  },

  {
    id: "streaming",
    head: {
      title: L("المشاهدة والحقوق", "Streaming and rights"),
      desc: L(
        "المشاهدة للمصادر المرخّصة فقط، مع صفحة حقوق ظاهرة للمستخدم ولوحة إدارة للروابط المعتمدة.",
        "Viewing for licensed sources only, with a public rights page and an admin panel for approved links."
      ),
      actions: [{ label: L("إضافة حق بث", "Add a right"), capability: "streaming.update" }]
    },
    contracts: ["streaming.rights", "streaming.update"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("حقوق معتمدة", "Approved rights"), unit: L("حق", "rights"), tone: "green" },
          { label: L("روابط نشطة", "Active links"), unit: L("رابط", "links"), tone: "blue" },
          { label: L("منتهية", "Expired"), unit: L("حق", "rights"), tone: "gold" },
          { label: L("بدون مصدر", "Missing source"), unit: L("مباراة", "matches"), tone: "red" }
        ]
      },
      {
        type: "table",
        title: L("حقوق البث", "Streaming rights"),
        desc: L("البطولة، صاحب الحق، مدة الصلاحية", "Competition, rights holder, validity"),
        icon: "eye",
        columns: [
          { label: L("البطولة", "Competition") },
          { label: L("صاحب الحق", "Rights holder") },
          { label: L("النطاق", "Region") },
          { label: L("من", "From") },
          { label: L("إلى", "To") },
          { label: L("الحالة", "State") }
        ],
        rows: [],
        empty: L("لا توجد حقوق محمّلة", "No rights loaded")
      },
      {
        type: "note",
        tone: "red",
        icon: "shield",
        text: L(
          "لا يُضاف رابط بث غير مرخّص. صفحة الحقوق العامة تشرح للمستخدم ما هو متاح قانونيًا، وتُحدَّث مع كل تغيير.",
          "No unlicensed stream link is added. The public rights page explains what is legally available and is updated with every change."
        )
      }
    ]
  }
];
