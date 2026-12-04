/* Chrome strings for the command center.
 *
 * Section content carries its own bilingual labels inline (see L() below), so
 * a section file stays readable and no label can exist in one language only:
 * the QA suite asserts every L() pair has both sides filled.
 */

export const DICT = {
  "brand.name": { ar: "كورهسطين", en: "KORASTINE" },
  "env.preview": { ar: "معاينة", en: "Preview" },
  "search.placeholder": { ar: "ابحث في الأقسام", en: "Search sections" },
  "theme.toggle": { ar: "تبديل الوضع الليلي والنهاري", en: "Toggle dark and light mode" },
  "menu.toggle": { ar: "القائمة", en: "Menu" },
  "nav.aria": { ar: "التنقل الرئيسي", en: "Main navigation" },
  "foot.note": {
    ar: "واجهة إدارية — لا تُنفّذ أي عملية قبل تأمينها على الخادم",
    en: "Admin interface - no operation runs before it is secured on the server"
  },
  "crumb": { ar: "مركز القيادة", en: "COMMAND CENTER" },

  "group.overview": { ar: "نظرة عامة", en: "Overview" },
  "group.guardian": { ar: "Guardian", en: "Guardian" },
  "group.editorial": { ar: "المحتوى والمباريات", en: "Content & matches" },
  "group.people": { ar: "المستخدمون", en: "People" },
  "group.growth": { ar: "النمو والتحليلات", en: "Growth & analytics" },
  "group.data": { ar: "البيانات والعمليات", en: "Data & operations" },
  "group.ops": { ar: "المنصة والأمان", en: "Platform & security" },

  "state.notConnected": { ar: "غير متصل", en: "Not connected" },
  "state.notConnectedDesc": {
    ar: "هذا القسم جاهز في الواجهة وينتظر ربطه بواجهة الخادم. لا تُعرض أي بيانات حتى يتم الربط.",
    en: "This section is built and waits for its server endpoint. Nothing is shown until the connection exists."
  },
  "state.awaiting": { ar: "بانتظار الربط", en: "Awaiting link" },
  "state.readonly": { ar: "قراءة فقط", en: "Read only" },
  "state.locked": { ar: "مقفلة", en: "Locked" },
  "state.lockedReason": {
    ar: "العمليات الإدارية مقفلة حتى تُؤمَّن على الخادم",
    en: "Admin operations are locked until they are secured on the server"
  },
  "state.readOnlyReason": {
    ar: "قراءة فقط — تعمل بعد ربط هذا القسم",
    en: "Read only - works once this section is connected"
  },
  "state.unknown": { ar: "غير معروف", en: "Unknown" },
  "state.noData": { ar: "لا توجد بيانات بعد", en: "No data yet" },
  "state.noDataDesc": {
    ar: "سيظهر المحتوى هنا بعد ربط هذا القسم بواجهة الخادم.",
    en: "Content appears here once this section is connected to its server endpoint."
  },
  "state.pending": { ar: "قيد الانتظار", en: "Pending" },

  "ui.contracts": { ar: "نقاط الربط", en: "Integration points" },
  "ui.contractsDesc": {
    ar: "العقود التي يستهلكها هذا القسم من واجهة الخادم.",
    en: "The server contracts this section consumes."
  },
  "ui.actions": { ar: "إجراءات", en: "Actions" },
  "ui.readonly": { ar: "قراءة فقط", en: "Read only" },
  "ui.owner.admin": { ar: "فريق الإدارة", en: "Admin team" },
  "ui.owner.guardian": { ar: "Guardian 360 (مساعد آخر)", en: "Guardian 360 (other assistant)" },
  "ui.lockedAction": { ar: "إجراء مقفل", en: "Locked action" },
  "ui.requiresServer": {
    ar: "يُفعَّل من الخادم بعد تأمينه",
    en: "Enabled by the server once secured"
  },
  "ui.method": { ar: "الطريقة", en: "Method" },
  "ui.path": { ar: "المسار", en: "Path" },
  "ui.state": { ar: "الحالة", en: "State" },
  "ui.auth": { ar: "التحقق", en: "Auth" },
  "ui.refresh": { ar: "تحديث", en: "Refresh" },
  "ui.filter": { ar: "تصفية", en: "Filter" },
  "ui.all": { ar: "الكل", en: "All" },
  "ui.rows": { ar: "صفوف", en: "rows" },
  "ui.slots": { ar: "خانات", en: "slots" },
  "ui.searchResults": { ar: "نتائج البحث", en: "Search results" },
  "ui.noResults": { ar: "لا يوجد قسم بهذا الاسم", en: "No section matches that" },

  "banner.preview.title": { ar: "واجهة فقط — بدون بيانات حقيقية", en: "Interface only - no real data" },
  "banner.preview.text": {
    ar: "هذه معاينة لهيكل الأقسام ونقاط الربط. كل قسم غير متصل يعرض حالته بوضوح، ولا تُعرض أي أرقام أو سجلات حقيقية.",
    en: "This is a preview of the section structure and integration points. Every unconnected section shows its state plainly, and no real figures or records are shown."
  },
  "banner.locked.title": { ar: "العمليات الإدارية مقفلة", en: "Admin operations are locked" },
  "banner.locked.text": {
    ar: "لا يمكن تنفيذ أي عملية إدارية من هذه الواجهة قبل تأمينها على الخادم: صلاحية إدارية موثقة، تسجيل في سجل العمليات، وتأكيد من الخادم. الأزرار تظهر مقفلة عن قصد.",
    en: "No admin operation can run from this interface until it is secured server-side: a verified admin role, an audit trail, and server confirmation. Buttons are shown locked on purpose."
  },
  "banner.readonly.title": { ar: "قسم يملكه مساعد آخر", en: "Section owned by another assistant" },
  "banner.readonly.text": {
    ar: "Guardian 360 والتخزين والمراقبة والأمان تُبنى في مسار عمل منفصل. هذه الشاشة تستهلك نتائجها للقراءة فقط ولا تعدّل ملفاتها أو جداولها أو نظام الصلاحيات.",
    en: "Guardian 360, storage, monitoring and security are built in a separate workstream. This screen consumes their output read-only and never edits their files, tables or the permissions system."
  }
};

let current = "ar";

export function setLang(lang) {
  current = lang === "en" ? "en" : "ar";
}

export function getLang() {
  return current;
}

/* Translate a dictionary key or an inline {ar,en} pair. */
export function t(value) {
  if (value == null) return "";
  if (typeof value === "string") {
    const hit = DICT[value];
    if (hit) return hit[current] || hit.ar || "";
    return value;
  }
  return value[current] || value.ar || "";
}

/* Inline bilingual label. Both sides are required; QA checks every pair. */
export function L(ar, en) {
  return { ar, en };
}

export const isBilingual = value =>
  !!value && typeof value === "object" && typeof value.ar === "string" && typeof value.en === "string";
