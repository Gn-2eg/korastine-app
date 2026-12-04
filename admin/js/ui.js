/* Small DOM toolkit: hyperscript, icons and the command center components.
 *
 * No framework and no build step: the whole admin surface is a handful of
 * modules the browser loads directly, which keeps the first paint fast and
 * keeps the public site's bundle untouched.
 */

import { t, L } from "./i18n.js";

const SVG_NS = "http://www.w3.org/2000/svg";

/* Icon paths are static strings owned by this file, never data. */
const ICONS = {
  gauge: '<path d="M12 20a8 8 0 1 1 8-8"/><path d="M12 12l4.2-4.2"/><circle cx="12" cy="12" r="1.6"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  shield: '<path d="M12 3l7.5 3v5.4c0 4.5-3.1 7.9-7.5 9.6-4.4-1.7-7.5-5.1-7.5-9.6V6z"/><path d="M9.2 12.1l2 2 3.6-3.9"/>',
  shieldAlert: '<path d="M12 3l7.5 3v5.4c0 4.5-3.1 7.9-7.5 9.6-4.4-1.7-7.5-5.1-7.5-9.6V6z"/><path d="M12 8.6v4.1"/><circle cx="12" cy="15.6" r=".7"/>',
  brain: '<path d="M9.4 4.6a3 3 0 0 0-3 3 2.6 2.6 0 0 0-1.4 4.7A2.9 2.9 0 0 0 6.8 18a3 3 0 0 0 5.2 1.4V4.6z"/><path d="M14.6 4.6a3 3 0 0 1 3 3 2.6 2.6 0 0 1 1.4 4.7A2.9 2.9 0 0 1 17.2 18a3 3 0 0 1-5.2 1.4"/>',
  wrench: '<path d="M14.8 6.2a3.6 3.6 0 0 1 4.9 4.8l-8.3 8.3a2.3 2.3 0 0 1-3.3-3.3z"/><path d="M6.3 6.3l2.4 2.4"/>',
  siren: '<path d="M6 18v-4a6 6 0 0 1 12 0v4z"/><path d="M4.5 18h15"/><path d="M12 4.4V2.8M5.6 6.6L4.4 5.4M18.4 6.6l1.2-1.2"/>',
  ball: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.9l3.8 2.7-1.5 4.4H9.7L8.2 10.6z"/>',
  trophy: '<path d="M7 3h10v5a5 5 0 0 1-10 0z"/><path d="M7 5H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4M12 13v5m-5 3h10m-8-3h6"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4.5 17.5l4.7-4.2 3.4 3 2.6-2.3 4.3 3.6"/>',
  radio: '<circle cx="12" cy="12" r="2.4"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4m8.4-8.4a6 6 0 0 1 0 8.4"/><path d="M5 5a10 10 0 0 0 0 14m14-14a10 10 0 0 1 0 14"/>',
  file: '<path d="M6.5 3.5h7l4.5 4.5v12.5h-11.5z"/><path d="M13.5 3.5V8H18"/>',
  users: '<circle cx="9" cy="8.4" r="3.2"/><path d="M3.5 19.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><path d="M16 6.2a3 3 0 0 1 0 5.9m1 2.5c2 .6 3.5 2.4 3.5 4.9"/>',
  lifebuoy: '<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="3.4"/><path d="M6.1 6.1l3.5 3.5m4.8 4.8l3.5 3.5m0-11.8l-3.5 3.5m-4.8 4.8l-3.5 3.5"/>',
  bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5z"/><path d="M5 16.5h14"/><path d="M10 19.5a2 2 0 0 0 4 0"/>',
  chart: '<path d="M3.5 20.2h17"/><rect x="5" y="11.5" width="3.6" height="6.2" rx="1.3"/><rect x="10.2" y="7.4" width="3.6" height="10.3" rx="1.3"/><rect x="15.4" y="4" width="3.6" height="13.7" rx="1.3"/>',
  megaphone: '<path d="M4 10.5v3l11 5V5.5z"/><path d="M15 8.4a3.6 3.6 0 0 1 0 7.2"/><path d="M6.4 13.6V19h3.2v-3.6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',
  headset: '<path d="M4.5 15v-3a7.5 7.5 0 0 1 15 0v3"/><rect x="2.8" y="14.4" width="3.4" height="5.2" rx="1.6"/><rect x="17.8" y="14.4" width="3.4" height="5.2" rx="1.6"/><path d="M19.5 19.6a3.4 3.4 0 0 1-3.4 2.4h-2"/>',
  database: '<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6"/><path d="M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>',
  clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.6V12l3.2 2"/>',
  zap: '<path d="M13.2 3L6 13.4h4.6L10.4 21 18 10.4h-4.7z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.6"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/><circle cx="12" cy="15.2" r="1.1"/>',
  code: '<path d="M9 7.5L4.5 12 9 16.5m6-9L19.5 12 15 16.5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3.2v2.4M12 18.4v2.4M4.8 7.9l2 1.2M17.2 14.9l2 1.2M4.8 16.1l2-1.2M17.2 9.1l2-1.2"/>',
  arrow: '<path d="M5 12h13m-5-5l5 5-5 5"/>',
  check: '<path d="M5 12.6l4.2 4.2L19 7.4"/>',
  alert: '<path d="M12 4.4l8.4 15H3.6z"/><path d="M12 9.6v4.2"/><circle cx="12" cy="16.8" r=".7"/>',
  info: '<circle cx="12" cy="12" r="8.4"/><path d="M12 11v5.4"/><circle cx="12" cy="8.2" r=".8"/>',
  external: '<path d="M14 4.5h5.5V10"/><path d="M19.5 4.5L11 13"/><path d="M18 14.5v4.5H5V6h4.5"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4.5V10h-5.5"/>',
  filter: '<path d="M4 6h16l-6 7v6l-4 2v-8z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  list: '<path d="M8 6.5h12M8 12h12M8 17.5h12"/><circle cx="4.6" cy="6.5" r=".8"/><circle cx="4.6" cy="12" r=".8"/><circle cx="4.6" cy="17.5" r=".8"/>',
  terminal: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M7.5 9.5l2.6 2.5-2.6 2.5M12.5 15h4"/>',
  server: '<rect x="3.5" y="4" width="17" height="6.4" rx="2"/><rect x="3.5" y="13.6" width="17" height="6.4" rx="2"/><path d="M7 7.2h.01M7 16.8h.01"/>',
  layers: '<path d="M12 3.5l8 4.3-8 4.3-8-4.3z"/><path d="M4 12.4l8 4.3 8-4.3"/><path d="M4 16.4l8 4.3 8-4.3"/>',
  calendar: '<rect x="3.6" y="5.4" width="16.8" height="15" rx="3"/><path d="M3.6 10h16.8M8.4 3.4v3.6m7.2-3.6v3.6"/>',
  sparkles: '<path d="M12 4l1.5 4.4L18 10l-4.5 1.6L12 16l-1.5-4.4L6 10l4.5-1.6z"/><path d="M18.4 15.6l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
  x: '<path d="M6.4 6.4l11.2 11.2M17.6 6.4L6.4 17.6"/>',
  eye: '<path d="M2.8 12S6 6.6 12 6.6 21.2 12 21.2 12 18 17.4 12 17.4 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.6"/>',
  key: '<circle cx="8" cy="12" r="3.4"/><path d="M11.4 12H20m-3 0v3m-3-3v2.2"/>',
  dot: '<circle cx="12" cy="12" r="2.4"/>'
};

export function icon(name, cls) {
  const el = document.createElementNS(SVG_NS, "svg");
  el.setAttribute("viewBox", "0 0 24 24");
  el.setAttribute("aria-hidden", "true");
  el.setAttribute("focusable", "false");
  if (cls) el.setAttribute("class", cls);
  el.innerHTML = ICONS[name] || ICONS.dot;
  return el;
}

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs && typeof attrs === "object") {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = String(v);
      else if (k === "dataset") Object.assign(el.dataset, v);
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, String(v));
    }
  }
  append(el, kids);
  return el;
}

export function append(parent, kids) {
  for (const kid of kids.flat(4)) {
    if (kid == null || kid === false) continue;
    parent.appendChild(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return parent;
}

export function frag(...kids) {
  const f = document.createDocumentFragment();
  append(f, kids);
  return f;
}

/* ------------------------------------------------------------- primitives */

export function chip(label, tone, opts = {}) {
  return h("span", {
    class: "chip" + (tone ? " chip-" + tone : "") + (opts.mono ? " chip-mono" : ""),
    text: t(label)
  }, opts.icon ? icon(opts.icon) : null);
}

export function awaitTag(label) {
  return h("span", { class: "await" }, icon("clock"), h("span", { text: t(label || "state.awaiting") }));
}

export function skel(width, large) {
  return h("span", { class: "sk" + (width ? " " + width : "") + (large ? " lg" : ""), "aria-hidden": "true" });
}

/* -------------------------------------------------------------- components */

export function card(opts) {
  const head = opts.title
    ? h("div", { class: "card-head" },
        opts.icon ? h("span", { class: "ci" }, icon(opts.icon)) : null,
        h("div", { class: "card-titles" },
          h("h3", { text: t(opts.title) }),
          opts.desc ? h("p", { text: t(opts.desc) }) : null),
        h("div", { class: "card-actions" },
          opts.badge ? chip(opts.badge.label, opts.badge.tone || "gold", opts.badge) : null,
          opts.actions || null))
    : null;

  const body = h("div", { class: "card-body" + (opts.tight ? " tight" : "") }, opts.body || []);
  const foot = opts.foot ? h("div", { class: "card-foot" }, opts.foot) : null;

  return h("section", {
    class: "card" + (opts.span ? " span-" + opts.span : ""),
    dataset: opts.id ? { card: opts.id } : undefined,
    "aria-label": opts.title ? t(opts.title) : undefined
  }, head, body, foot);
}

export function kpi(opts) {
  return h("article", { class: "kpi", dataset: { tone: opts.tone || "green", state: opts.value!=null?"connected":"not_connected" } },
    h("span", { class: "k-label", text: t(opts.label) }),
    h("span", { class: "k-value" },
      opts.value != null ? h("b", { text: String(opts.value) }) : skel("w-60", true),
      opts.unit ? h("span", { class: "unit", text: t(opts.unit) }) : null),
    h("span", { class: "k-hint" },
      opts.value == null ? awaitTag() : t(opts.hint || "")));
}

export function table(opts) {
  const head = h("thead", null, h("tr", null,
    opts.columns.map(col => h("th", { text: t(col.label), style: col.align ? { textAlign: col.align } : undefined }))));

  const rows = (opts.rows || []).map(row =>
    h("tr", null, opts.columns.map(col =>
      h("td", { class: col.mono ? "mono" : undefined, text: row[col.key] != null ? String(row[col.key]) : "" }))));

  if (!rows.length) {
    rows.push(h("tr", null, h("td", { colspan: opts.columns.length },
      h("div", { class: "tbl-empty" }, t(opts.empty || "state.noData")))));
  }

  return h("div", { class: "table-wrap" },
    h("table", { class: "tbl" }, head, h("tbody", null, rows)));
}

export function emptyState(opts = {}) {
  return h("div", { class: "empty", dataset: { state: "not_connected" } },
    h("span", { class: "e-ico" }, icon(opts.icon || "database")),
    h("h4", { text: t(opts.title || "state.noData") }),
    h("p", { text: t(opts.desc || "state.noDataDesc") }),
    h("div", { class: "e-meta" },
      awaitTag(),
      opts.contract ? chip(opts.contract, "gold", { mono: true }) : null));
}

export function note(opts) {
  const tone = opts.tone ? " note-" + opts.tone : "";
  return h("div", { class: "note" + tone },
    icon(opts.icon || "info"),
    h("div", null,
      opts.title ? h("b", { text: t(opts.title) }) : null,
      h("span", { text: t(opts.text) })));
}

export function statusList(items) {
  return h("div", { class: "status-list" }, items.map(item =>
    h("div", { class: "status-row" },
      h("span", { class: "dot dot-unknown", "aria-hidden": "true" }),
      h("span", { class: "sr-text" },
        h("b", { text: t(item.label) }),
        item.desc ? h("span", { text: t(item.desc) }) : null),
      h("span", { class: "sr-state", text: t(item.state || "state.unknown") }))));
}

export function kvList(items) {
  return h("dl", { class: "kv" }, items.map(item =>
    h("div", { class: "kv-row" },
      h("dt", { text: t(item.label) }),
      h("dd", { class: item.mono ? "mono" : undefined },
        item.value != null ? String(item.value) : awaitTag()))));
}

export function chart(opts = {}) {
  return h("div", { class: "chart", role: "img", "aria-label": t(opts.label || "state.noData") },
    h("div", { class: "c-empty" }, icon("chart"), h("span", { text: t(opts.label || "state.noData") })),
    h("div", { class: "c-axis" }, h("span", { text: "—" }), h("span", { text: "—" })));
}

export function gauge(opts = {}) {
  const ring = document.createElementNS(SVG_NS, "svg");
  ring.setAttribute("viewBox", "0 0 120 120");
  ring.setAttribute("aria-hidden", "true");
  ring.innerHTML =
    '<circle class="g-track" cx="60" cy="60" r="48"/>' +
    '<circle class="g-val" cx="60" cy="60" r="48" transform="rotate(-90 60 60)"/>' +
    '<text class="g-txt" x="60" y="58" text-anchor="middle">—</text>' +
    '<text class="g-txt" x="60" y="76" text-anchor="middle" style="font-size:9px">/ 100</text>';

  return h("div", { class: "gauge", dataset: { state: "not_connected" } },
    ring,
    h("div", { class: "g-meta" },
      h("span", { class: "k-label", text: t(opts.label) }),
      awaitTag(),
      opts.hint ? h("span", { class: "k-hint", text: t(opts.hint) }) : null));
}

export function gallery(opts = {}) {
  const count = Math.min(opts.count || 8, 24);
  const items = [];
  for (let i = 0; i < count; i++) {
    items.push(h("div", { class: "gal-item" },
      h("span", { class: "gal-box" }, icon("image")),
      h("span", { text: t(opts.slotLabel || "ui.slots") })));
  }
  return h("div", { class: "gallery", dataset: { state: "not_connected" } }, items);
}

export function flagRow(item) {
  return h("div", { class: "flag-row" },
    h("div", { class: "fr-text" },
      h("b", { text: t(item.label) }),
      item.desc ? h("span", { text: t(item.desc) }) : null),
    chip("state.locked", "gold", { icon: "lock" }),
    h("span", { class: "switch", "aria-hidden": "true" }));
}

/* A button that cannot run yet.
 *
 * A write carries `capability` and is gated server-side. A read carries
 * `read: true` with its contract: it needs no capability, but it still does
 * nothing until the section is connected, so it is shown disabled with the
 * honest reason. */
export function lockedButton(label, opts = {}) {
  const isRead = !opts.capability && !!opts.read;
  const el = h("button", {
    type: "button",
    class: "btn" + (opts.tone === "primary" ? " btn-primary" : opts.tone === "gold" ? " btn-gold" : "") + (opts.small ? " btn-sm" : ""),
    "data-locked": "true",
    "data-read": isRead ? String(opts.contract || "") : null,
    "aria-disabled": "true",
    title: t(isRead ? "state.readOnlyReason" : "state.lockedReason"),
    dataset: { capability: opts.capability || (isRead ? "read:" + (opts.contract || "") : "unassigned") }
  }, icon(isRead ? "eye" : "lock", "lock"), h("span", { text: t(label) }));
  el.addEventListener("click", event => {
    event.preventDefault();
    el.dispatchEvent(new CustomEvent("admin:locked", { bubbles: true, detail: { capability: opts.capability } }));
  });
  return el;
}

export function field(item) {
  return h("div", { class: "field" + (item.span ? " span-full" : "") },
    h("label", { text: t(item.label) }),
    h("div", { class: "control", "data-disabled": "true" },
      h("span", { class: "ph", text: t(item.placeholder || "state.awaiting") }),
      item.hint ? h("span", { class: "chip chip-mono", text: t(item.hint) }) : null));
}

export function contractsTable(list) {
  if (!list.length) return emptyState({ icon: "code", title: "state.noData" });
  return h("div", { class: "contract-list" }, list.map(c =>
    h("div", { class: "contract-row", dataset: { contract: c.id } },
      h("span", { class: "c-method", dataset: { m: c.method }, text: c.method }),
      h("div", { class: "c-main" },
        h("code", { text: c.path }),
        h("span", { text: t(c.purpose) })),
      h("div", { class: "c-side" },
        c.owner === "guardian" ? chip("ui.owner.guardian", "blue") : null,
        c.mutating ? chip("state.locked", "gold", { icon: "lock" }) : chip("state.readonly", null, { icon: "eye" }),
        awaitTag()))));
}

export function pageHead(opts) {
  return h("div", { class: "page-head" },
    h("div", { class: "ph-text" },
      h("h2", { text: t(opts.title) }),
      opts.desc ? h("p", { text: t(opts.desc) }) : null),
    opts.actions && opts.actions.length
      ? h("div", { class: "ph-actions" }, opts.actions.map(a => lockedButton(a.label, a)))
      : null);
}

export function strip(items) {
  const nodes = [];
  items.forEach((item, i) => {
    if (i) nodes.push(h("span", { class: "strip-sep", "aria-hidden": "true" }));
    nodes.push(h("span", { class: "strip-item" }, item.icon ? icon(item.icon) : null,
      h("span", { text: item.text != null ? String(item.text) : t(item.label) })));
  });
  return h("div", { class: "strip" }, nodes);
}

export { L };
