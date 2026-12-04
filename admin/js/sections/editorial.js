/* Editorial group: matches, competitions, logos, live monitoring and content. */

import { L } from "../i18n.js";

export const sections = [
  {
    id: "matches",
    head: {
      title: L("إدارة المباريات", "Match management"),
      desc: L(
        "مصدر واحد للحقيقة لكل مباراة: الفريقان، الموعد، النتيجة، المصدر، ووقت آخر تحديث. لا تُعرض بيانات قديمة كأنها جديدة.",
        "One source of truth per match: teams, kick-off, score, source and last update. Stale data is never shown as fresh."
      ),
      actions: [{ label: L("تعديل مباراة", "Edit a match"), capability: "matches.update" }]
    },
    contracts: ["matches.list", "matches.update"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("مباريات اليوم", "Matches today"), unit: L("مباراة", "matches"), tone: "green" },
          { label: L("مباشرة الآن", "Live now"), unit: L("مباراة", "matches"), tone: "green" },
          { label: L("بانتظار التأكيد", "Awaiting confirmation"), unit: L("مباراة", "matches"), tone: "gold" },
          { label: L("بيانات قديمة", "Stale entries"), unit: L("مباراة", "matches"), tone: "red" }
        ]
      },
      {
        type: "form",
        title: L("تصفية", "Filter"),
        desc: L("التصفية قراءة فقط ولا تحتاج صلاحية", "Filtering is a read and needs no capability"),
        icon: "filter",
        fields: [
          { label: L("البطولة", "Competition") },
          { label: L("اليوم", "Day") },
          { label: L("الحالة", "State") },
          { label: L("المصدر", "Source") }
        ],
        submit: { label: L("تطبيق", "Apply"), read: true, contract: "matches.list" }
      },
      {
        type: "table",
        title: L("المباريات", "Matches"),
        desc: L("الأحدث أولًا", "Newest first"),
        icon: "ball",
        columns: [
          { label: L("الموعد", "Kick-off") },
          { label: L("البطولة", "Competition") },
          { label: L("صاحب الأرض", "Home") },
          { label: L("الضيف", "Away") },
          { label: L("النتيجة", "Score") },
          { label: L("الحالة", "State") },
          { label: L("المصدر", "Source") },
          { label: L("آخر تحديث", "Last update") }
        ],
        rows: [],
        empty: L("لا توجد مباريات محمّلة", "No matches loaded")
      },
      {
        type: "note",
        tone: "gold",
        icon: "clock",
        text: L(
          "كل صف يحمل وقت آخر تحديث من مصدره. إذا تجاوز الحد المسموح يظهر بوسم «بيانات قديمة» ولا يُعرض كأنه مباشر.",
          "Every row carries the last update time from its source. Past the allowed age it is marked stale and never shown as live."
        )
      }
    ]
  },

  {
    id: "competitions",
    head: {
      title: L("إدارة البطولات", "Competition management"),
      desc: L(
        "البطولات المعتمدة وترتيبها في التنقل: الدوريات قبل الكؤوس، والبطولات الإقليمية في مكانها.",
        "Approved competitions and their order in navigation: leagues before cups, with regional competitions in place."
      ),
      actions: [{ label: L("تعديل بطولة", "Edit a competition"), capability: "competitions.update" }]
    },
    contracts: ["competitions.list", "competitions.update"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("بطولات معتمدة", "Approved competitions"), unit: L("بطولة", "comps"), tone: "green" },
          { label: L("دوريات", "Leagues"), unit: L("دوري", "leagues"), tone: "green" },
          { label: L("كؤوس", "Cups"), unit: L("كأس", "cups"), tone: "gold" },
          { label: L("بدون شعار", "Missing logo"), unit: L("بطولة", "comps"), tone: "red" }
        ]
      },
      {
        type: "table",
        title: L("البطولات", "Competitions"),
        desc: L("الترتيب يطابق ما يراه المستخدم", "Order matches what the visitor sees"),
        icon: "trophy",
        columns: [
          { label: L("الاسم", "Name") },
          { label: L("النوع", "Kind") },
          { label: L("الدولة", "Country") },
          { label: L("الترتيب", "Order") },
          { label: L("المباريات", "Matches") },
          { label: L("الحالة", "State") }
        ],
        rows: [],
        empty: L("لا توجد بطولات محمّلة", "No competitions loaded")
      },
      {
        type: "note",
        icon: "info",
        text: L(
          "لا تُحذف بطولة أو تُخفى من هنا قبل التأكد من عدم كسر روابط أو صفحات قائمة. الحذف يحتاج تأكيدًا على الخادم.",
          "No competition is deleted or hidden here before confirming it breaks no existing link or page. Deletion needs server confirmation."
        )
      }
    ]
  },

  {
    id: "logos",
    head: {
      title: L("إدارة الشعارات", "Logo management"),
      desc: L(
        "تغطية الشعارات لكل فريق، مع نسخ فاتحة وداكنة عند الحاجة. الشعارات الأصلية لا تُحذف ولا تُستبدل دون اعتماد.",
        "Logo coverage for every team, with light and dark variants where needed. Original logos are never deleted or replaced without approval."
      ),
      actions: [{ label: L("رفع شعار", "Upload a logo"), capability: "logos.upload" }]
    },
    contracts: ["logos.list", "logos.upload"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("شعارات معتمدة", "Approved logos"), unit: L("شعار", "logos"), tone: "green" },
          { label: L("تغطية الفرق", "Team coverage"), unit: L("%", "%"), tone: "green" },
          { label: L("نسخ فاتحة وداكنة", "Light and dark pairs"), unit: L("زوج", "pairs"), tone: "gold" },
          { label: L("فرق بدون شعار", "Teams without a logo"), unit: L("فريق", "teams"), tone: "red" }
        ]
      },
      {
        type: "gallery",
        title: L("شبكة الشعارات", "Logo grid"),
        desc: L("خانات الشعارات المعتمدة", "Slots for approved logos"),
        icon: "image",
        count: 12,
        slotLabel: L("شعار", "logo")
      },
      {
        type: "table",
        title: L("فرق بدون شعار", "Teams without a logo"),
        desc: L("تحتاج رفعًا أو اعتمادًا", "Need an upload or approval"),
        icon: "alert",
        columns: [
          { label: L("الفريق", "Team") },
          { label: L("البطولة", "Competition") },
          { label: L("آخر محاولة", "Last attempt") },
          { label: L("الحالة", "State") }
        ],
        rows: [],
        empty: L("لا توجد فرق ناقصة محمّلة", "No missing teams loaded")
      },
      {
        type: "note",
        tone: "gold",
        icon: "shield",
        text: L(
          "الشعار الأصلي يبقى محفوظًا عند أي استبدال، وكل رفع يحتاج صلاحية وتسجيلًا في سجل العمليات.",
          "The original logo is kept on every replacement, and every upload needs a capability and an audit entry."
        )
      }
    ]
  },

  {
    id: "live",
    head: {
      title: L("مراقبة المباريات المباشرة", "Live match monitoring"),
      desc: L(
        "ما يحدث الآن: المباريات المباشرة، تدفق الأحداث، وصحة التحديث كل 4 ثوانٍ للمباريات المؤهلة.",
        "What is happening now: live matches, the event stream, and the health of the 4-second refresh for eligible matches."
      ),
      actions: []
    },
    contracts: ["live.feed", "live.events", "matches.list"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("مباشرة الآن", "Live now"), unit: L("مباراة", "matches"), tone: "green" },
          { label: L("مؤهلة للتحديث السريع", "Eligible for fast refresh"), unit: L("مباراة", "matches"), tone: "green" },
          { label: L("تأخر التحديث", "Refresh lag"), unit: L("ثانية", "s"), tone: "gold" },
          { label: L("أحداث آخر ساعة", "Events, last hour"), unit: L("حدث", "events"), tone: "blue" }
        ]
      },
      {
        type: "table",
        title: L("المباريات المباشرة", "Live matches"),
        desc: L("النتيجة والدقيقة الحالية", "Score and current minute"),
        icon: "radio",
        columns: [
          { label: L("البطولة", "Competition") },
          { label: L("المباراة", "Match") },
          { label: L("النتيجة", "Score") },
          { label: L("الدقيقة", "Minute") },
          { label: L("المصدر", "Source") },
          { label: L("آخر تحديث", "Last update") }
        ],
        rows: [],
        empty: L("لا توجد مباريات مباشرة محمّلة", "No live matches loaded")
      },
      {
        type: "split",
        cols: 2,
        columns: [
          [{
            type: "statusList",
            title: L("صحة التدفق", "Feed health"),
            desc: L("من live/feed", "From live/feed"),
            icon: "server",
            items: [
              { label: L("تحديث كل 4 ثوانٍ", "4-second refresh"), desc: L("للمباريات المؤهلة فقط", "Eligible matches only") },
              { label: L("إشعارات الأهداف", "Goal notifications"), desc: L("الصوت والاهتزاز", "Sound and haptics") },
              { label: L("تحديث مركز المباراة", "Match center update"), desc: L("الأحداث والإحصائيات", "Events and stats") },
              { label: L("الحماية من التحديث الزائد", "Over-refresh protection"), desc: L("يتوقف عند ضغط المصدر", "Stops under source pressure") }
            ]
          }],
          [{ type: "chart", title: L("زمن الاستجابة", "Response time"), desc: L("آخر ساعة", "Last hour"), label: L("لا توجد قياسات بعد", "No measurements yet") }]
        ]
      },
      {
        type: "table",
        title: L("تدفق الأحداث", "Event stream"),
        desc: L("أحدث الأحداث أولًا", "Newest first"),
        icon: "list",
        columns: [
          { label: L("الوقت", "Time") },
          { label: L("المباراة", "Match") },
          { label: L("الحدث", "Event") },
          { label: L("الفريق", "Team") },
          { label: L("المصدر", "Source") }
        ],
        rows: [],
        empty: L("لا توجد أحداث محمّلة", "No events loaded")
      }
    ]
  },

  {
    id: "content",
    head: {
      title: L("إدارة المحتوى وSEO", "Content and SEO"),
      desc: L(
        "الصفحات الثابتة، صفحة الحقوق، صفحة «عن كورهسطين»، وبيانات السيو المنظمة — كلها تُراجع قبل النشر.",
        "Static pages, the rights page, the about page and structured SEO data - all reviewed before publishing."
      ),
      actions: [{ label: L("تعديل صفحة", "Edit a page"), capability: "content.update" }]
    },
    contracts: ["content.pages", "content.update", "seo.status", "seo.submit"],
    layout: [
      {
        type: "kpis",
        items: [
          { label: L("صفحات منشورة", "Published pages"), unit: L("صفحة", "pages"), tone: "green" },
          { label: L("صفحات في المسودة", "Draft pages"), unit: L("صفحة", "pages"), tone: "gold" },
          { label: L("روابط في خريطة الموقع", "Sitemap URLs"), unit: L("رابط", "URLs"), tone: "blue" },
          { label: L("صفحات بلا وصف", "Pages without a description"), unit: L("صفحة", "pages"), tone: "red" }
        ]
      },
      {
        type: "table",
        title: L("الصفحات", "Pages"),
        desc: L("المسار، العنوان، الحالة", "Path, title, state"),
        icon: "file",
        columns: [
          { label: L("المسار", "Path") },
          { label: L("العنوان", "Title") },
          { label: L("اللغة", "Language") },
          { label: L("الحالة", "State") },
          { label: L("آخر تعديل", "Last edit") }
        ],
        rows: [],
        empty: L("لا توجد صفحات محمّلة", "No pages loaded")
      },
      {
        type: "split",
        cols: 2,
        columns: [
          [{
            type: "statusList",
            title: L("فحوصات السيو", "SEO checks"),
            desc: L("من seo/status", "From seo/status"),
            icon: "search",
            items: [
              { label: L("خريطة الموقع", "Sitemap"), desc: L("sitemap.xml", "sitemap.xml") },
              { label: L("بيانات منظمة", "Structured data"), desc: L("schema.org للفريق والمؤسس", "schema.org for team and founder") },
              { label: L("الوصف والعنوان", "Title and description"), desc: L("لكل صفحة", "Per page") },
              { label: L("روابط داخلية", "Internal links"), desc: L("من الأرشيف إلى الصفحات", "From archive to pages") }
            ]
          }],
          [{
            type: "form",
            title: L("إرسال خريطة الموقع", "Submit sitemap"),
            desc: L("إجراء يحتاج صلاحية من الخادم", "Needs a server-granted capability"),
            icon: "external",
            fields: [{ label: L("خريطة الموقع", "Sitemap"), span: true }],
            submit: { label: L("إرسال", "Submit"), capability: "seo.submit" }
          }]
        ]
      }
    ]
  }
];
