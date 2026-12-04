/* Section registry: navigation metadata only.
 *
 * Content lives in ./sections/<group>.js so a group of screens is one small
 * download, loaded the first time it is opened. The QA suite imports this file
 * and the section modules directly and checks they agree.
 */

export const GROUPS = [
  { id: "overview", label: "group.overview" },
  { id: "guardian", label: "group.guardian" },
  { id: "editorial", label: "group.editorial" },
  { id: "people", label: "group.people" },
  { id: "growth", label: "group.growth" },
  { id: "data", label: "group.data" },
  { id: "ops", label: "group.ops" }
];

export const REGISTRY = [
  { id: "dashboard", group: "overview", icon: "gauge", module: "./sections/overview.js" },

  { id: "guardian360", group: "guardian", icon: "shield", module: "./sections/guardian.js", readonly: true },
  { id: "guardianAi", group: "guardian", icon: "brain", module: "./sections/guardian.js", readonly: true },
  { id: "autoRepair", group: "guardian", icon: "wrench", module: "./sections/guardian.js" },
  { id: "emergency", group: "guardian", icon: "siren", module: "./sections/guardian.js" },

  { id: "matches", group: "editorial", icon: "ball", module: "./sections/editorial.js" },
  { id: "competitions", group: "editorial", icon: "trophy", module: "./sections/editorial.js" },
  { id: "logos", group: "editorial", icon: "image", module: "./sections/editorial.js" },
  { id: "live", group: "editorial", icon: "radio", module: "./sections/editorial.js" },
  { id: "content", group: "editorial", icon: "file", module: "./sections/editorial.js" },

  { id: "users", group: "people", icon: "users", module: "./sections/people.js" },
  { id: "support", group: "people", icon: "lifebuoy", module: "./sections/people.js" },

  { id: "notifications", group: "growth", icon: "bell", module: "./sections/growth.js" },
  { id: "analytics", group: "growth", icon: "chart", module: "./sections/growth.js" },
  { id: "ads", group: "growth", icon: "megaphone", module: "./sections/growth.js" },
  { id: "predictions", group: "growth", icon: "sparkles", module: "./sections/growth.js" },
  { id: "streaming", group: "growth", icon: "eye", module: "./sections/growth.js" },

  { id: "sources", group: "data", icon: "database", module: "./sections/data.js" },
  { id: "backups", group: "data", icon: "layers", module: "./sections/data.js" },
  { id: "scheduling", group: "data", icon: "clock", module: "./sections/data.js" },

  { id: "performance", group: "ops", icon: "zap", module: "./sections/ops.js" },
  { id: "security", group: "ops", icon: "shieldAlert", module: "./sections/ops.js" },
  { id: "simulation", group: "ops", icon: "terminal", module: "./sections/ops.js" },
  { id: "settings", group: "ops", icon: "settings", module: "./sections/ops.js" }
];

export const DEFAULT_SECTION = "dashboard";

export function sectionMeta(id) {
  return REGISTRY.find(s => s.id === id) || null;
}

export function sectionsOfGroup(groupId) {
  return REGISTRY.filter(s => s.group === groupId);
}
