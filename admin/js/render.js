/* Blueprint renderer.
 *
 * Sections are declarative: a section file lists cards, tables, notes and
 * integration points, and this module turns that into the designed layout.
 * Keeping the vocabulary small means every screen looks like the same product
 * and the QA suite can validate all of them mechanically.
 */

import { h, icon, card, kpi, table, emptyState, note, statusList, kvList, chart, gauge, gallery, field, lockedButton, flagRow, contractsTable, chip } from "./ui.js";
import { t } from "./i18n.js";

const NODE_TYPES = [
  "kpis", "grid", "card", "table", "statusList", "note", "kv", "chart",
  "gauge", "gallery", "form", "chat", "flags", "split", "empty"
];

export function nodeTypes() {
  return NODE_TYPES.slice();
}

function gridOf(cols, items) {
  return h("div", { class: "grid g-" + (cols || 3) }, items);
}

/* A grid item is either a card blueprint or a whole node (a table, a note).
 * Card bodies may nest nodes too, so every nested blueprint object is turned
 * into DOM here rather than being stringified into the page. */
function asCard(item) {
  if (item && item.type) return renderNode(item);
  const body = (item.body || []).map(child => (child && child.type ? renderNode(child) : child));
  return card(Object.assign({}, item, { body }));
}

function renderForm(node) {
  return card({
    title: node.title,
    desc: node.desc,
    icon: node.icon || "file",
    badge: { label: "state.locked", tone: "gold", icon: "lock" },
    body: [
      h("div", { class: "form-grid" }, (node.fields || []).map(field)),
      h("div", { class: "ph-actions" }, lockedButton(node.submit && node.submit.label || "ui.actions",
        Object.assign({ tone: "primary" }, node.submit))),
      note({ tone: "gold", icon: "lock", text: "banner.locked.text" })
    ]
  });
}

function renderChat(node) {
  return card({
    title: node.title,
    desc: node.desc,
    icon: "brain",
    body: [
      h("div", { class: "chat" },
        h("div", { class: "chat-log", dataset: { state: "not_connected" } },
          emptyState({ icon: "sparkles", title: "state.noData", desc: node.emptyDesc })),
        h("div", { class: "chat-suggest" },
          (node.prompts || []).map(p => h("button", { type: "button", "aria-disabled": "true" }, icon("sparkles"), h("span", { text: t(p) })))),
        lockedButton(node.submit && node.submit.label || "ui.actions",
          Object.assign({ tone: "primary" }, node.submit)))
    ]
  });
}

export function renderNode(node) {
  switch (node.type) {
    case "kpis":
      return gridOf(4, node.items.map(item => kpi(item)));

    case "grid":
      return gridOf(node.cols, node.items.map(asCard));

    case "card":
      return asCard(node);

    case "table":
      return card({
        title: node.title,
        desc: node.desc,
        icon: node.icon,
        badge: node.badge,
        tight: true,
        body: [table(node)]
      });

    case "statusList":
      return card({
        title: node.title,
        desc: node.desc,
        icon: node.icon || "server",
        body: [statusList(node.items)]
      });

    case "note":
      return note(node);

    case "kv":
      return card({
        title: node.title,
        desc: node.desc,
        icon: node.icon || "list",
        body: [kvList(node.items)]
      });

    case "chart":
      return card({
        title: node.title,
        desc: node.desc,
        icon: node.icon || "chart",
        body: [chart({ label: node.label || "state.noData" })]
      });

    case "gauge":
      return card({
        title: node.title,
        desc: node.desc,
        icon: node.icon || "gauge",
        body: [gauge({ label: node.label || "state.noData", hint: node.hint })]
      });

    case "gallery":
      return card({
        title: node.title,
        desc: node.desc,
        icon: node.icon || "image",
        body: [gallery(node)]
      });

    case "form":
      return renderForm(node);

    case "chat":
      return renderChat(node);

    case "flags":
      return card({
        title: node.title,
        desc: node.desc,
        icon: node.icon || "settings",
        body: (node.items || []).map(flagRow)
      });

    case "split":
      return h("div", { class: "grid g-" + (node.cols || 2) },
        (node.columns || []).map(col => h("div", { class: "grid" }, col.map(renderNode))));

    case "empty":
      return card({
        title: node.title,
        desc: node.desc,
        icon: node.icon || "database",
        body: [emptyState(node)]
      });

    default:
      return note({ tone: "red", icon: "alert", text: "Unknown node: " + String(node.type) });
  }
}

export function renderLayout(layout) {
  const nodes = [];
  for (const node of layout || []) nodes.push(renderNode(node));
  return nodes;
}

export function contractsCard(section) {
  const list = (section.contracts || []).map(id => {
    const found = section.resolvedContracts.find(c => c.id === id);
    return found;
  }).filter(Boolean);

  return card({
    id: "contracts",
    title: "ui.contracts",
    desc: "ui.contractsDesc",
    icon: "code",
    tight: true,
    body: [contractsTable(list)],
    foot: [
      chip(section.contracts.length + " " + t("ui.contracts"), "gold", { mono: false }),
      chip("state.readonly", null, { icon: "eye" })
    ]
  });
}
