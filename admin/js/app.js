/* KORASTINE COMMAND CENTER - application shell.
 *
 * Responsibilities: preferences (theme, language, sidebar), navigation,
 * hash routing, the safety banners, and the one place a locked action can
 * explain itself. Section content is loaded per group on demand.
 */

import CONFIG from "./config.js";
import { t, setLang, getLang } from "./i18n.js";
import * as api from "./api.js";
import {loginPanel,livePanels} from "./live-data.js";
import { h, icon, pageHead, strip, note, card, emptyState, append } from "./ui.js";
import { renderLayout, contractsCard } from "./render.js";
import { GROUPS, REGISTRY, DEFAULT_SECTION, sectionMeta, sectionsOfGroup } from "./registry.js";

const PREFS_KEY = "korastine_admin_prefs_v1";
const DEFAULTS = { theme: "dark", lang: "ar", navCollapsed: false };

const el = id => document.getElementById(id);
const dom = {
  app: el("app"),
  main: el("main"),
  nav: el("navRoot"),
  sidebar: el("sidebar"),
  scrim: el("scrim"),
  menuBtn: el("menuBtn"),
  themeBtn: el("themeBtn"),
  search: el("searchInput"),
  pageTitle: el("pageTitle"),
  crumb: el("crumb"),
  bannerSlot: el("bannerSlot"),
  toast: el("toast"),
  ver: el("verLine")
};

let prefs = loadPrefs();
const moduleCache = new Map();
let currentId = null;
let renderVersion=0;
let loginNotice=null;
let toastTimer = null;

/* ------------------------------------------------------------- preferences */

function loadPrefs() {
  const fromUrl = new URLSearchParams(location.search);
  const seeded = {};
  const lang = fromUrl.get("lang");
  const theme = fromUrl.get("theme");
  if (lang === "ar" || lang === "en") seeded.lang = lang;
  if (theme === "dark" || theme === "light") seeded.theme = theme;
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return Object.assign({}, DEFAULTS, raw ? JSON.parse(raw) : {}, seeded);
  } catch (_) {
    return Object.assign({}, DEFAULTS, seeded);
  }
}

function savePrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch (_) {
    /* private mode or a sandboxed frame: preferences last for this session */
  }
}

function applyPrefs() {
  const root = document.documentElement;
  root.dataset.theme = prefs.theme === "light" ? "light" : "dark";
  root.lang = prefs.lang === "en" ? "en" : "ar";
  root.dir = prefs.lang === "en" ? "ltr" : "rtl";
  dom.app.classList.toggle("nav-collapsed", !!prefs.navCollapsed);
  setLang(prefs.lang);

  document.querySelectorAll(".seg-btn").forEach(btn => {
    btn.setAttribute("aria-pressed", btn.dataset.lang === prefs.lang ? "true" : "false");
  });
  const themeBtn = dom.themeBtn;
  if (themeBtn) {
    const label = t("theme.toggle");
    themeBtn.setAttribute("aria-label", label);
    themeBtn.setAttribute("title", label);
  }
  document.querySelectorAll("[data-i18n]").forEach(node => {
    node.textContent = t(node.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-attr]").forEach(node => {
    for (const pair of node.dataset.i18nAttr.split(",")) {
      const [attr, key] = pair.split(":");
      if (attr && key) node.setAttribute(attr.trim(), t(key.trim()));
    }
  });
}

/* ----------------------------------------------------------------- banners */

function renderBanners() {
  const nodes = [];
  nodes.push(note({
    tone: "gold",
    icon: "info",
    title: "banner.preview.title",
    text: "banner.preview.text"
  }));
  nodes.push(note({
    icon: "lock",
    title: "banner.locked.title",
    text: "banner.locked.text"
  }));
  dom.bannerSlot.replaceChildren(...nodes);
}

/* -------------------------------------------------------------- navigation */

function renderNav(query) {
  const q = (query || "").trim().toLowerCase();
  const groups = [];

  for (const group of GROUPS) {
    const items = sectionsOfGroup(group.id).filter(meta => {
      if (!q) return true;
      const title = t(blueprintTitle(meta.id)).toLowerCase();
      return title.includes(q) || meta.id.toLowerCase().includes(q);
    });
    if (!items.length) continue;

    const wrap = h("div", { class: "nav-group" },
      h("div", { class: "nav-group-label", text: t(group.label) }),
      items.map(meta => h("a", {
        class: "nav-item",
        href: "#/" + meta.id,
        dataset: { nav: meta.id },
        title: t(blueprintTitle(meta.id)),
        "aria-current": meta.id === currentId ? "page" : null
      },
        icon(meta.icon),
        h("span", { class: "nav-label", text: t(blueprintTitle(meta.id)) }),
        meta.readonly ? h("span", { class: "nav-dot", "aria-hidden": "true" }) : null)));
    groups.push(wrap);
  }

  if (!groups.length) {
    groups.push(h("div", { class: "nav-group" },
      h("div", { class: "nav-group-label", text: t("ui.searchResults") }),
      h("div", { class: "nav-item", "aria-disabled": "true" },
        icon("search"), h("span", { class: "nav-label", text: t("ui.noResults") }))));
  }

  dom.nav.replaceChildren(...groups);
}

/* Section titles are needed by the nav before a module is loaded, so each
 * blueprint title is mirrored in a tiny lookup filled during boot. */
const TITLES = new Map();
export function blueprintTitle(id) {
  return TITLES.get(id) || id;
}

async function preloadTitles() {
  const modules = new Map();
  for (const meta of REGISTRY) {
    if (!modules.has(meta.module)) modules.set(meta.module, loadGroup(meta.module));
  }
  for (const [path, promise] of modules) {
    const mod = await promise;
    for (const section of mod.sections || []) TITLES.set(section.id, section.head.title);
  }
}

/* --------------------------------------------------------------- rendering */

async function loadGroup(path) {
  if (!moduleCache.has(path)) moduleCache.set(path, import(path));
  return moduleCache.get(path);
}

async function renderSection(id) {
  const version=++renderVersion;
  const meta = sectionMeta(id) || sectionMeta(DEFAULT_SECTION);
  const mod = await loadGroup(meta.module);
  const blueprint = (mod.sections || []).find(s => s.id === meta.id);

  if (!blueprint) {
    dom.main.replaceChildren(card({
      title: "state.noData",
      icon: "alert",
      body: [emptyState({ icon: "alert", title: "state.noData", desc: "state.noDataDesc" })]
    }));
    return;
  }

  if(version!==renderVersion)return;
  currentId = meta.id;
  const resolvedContracts = api.contractsFor(blueprint.contracts);
  const section = Object.assign({}, blueprint, { resolvedContracts });

  const head = pageHead({
    title: blueprint.head.title,
    desc: blueprint.head.desc,
    actions: blueprint.head.actions || []
  });

  const stripItems = [
    { icon: "clock", label: "state.notConnected" },
    { icon: "code", text: resolvedContracts.length + " " + t("ui.contracts") },
    { icon: "eye", label: blueprint.readonly ? "state.readonly" : "ui.actions" }
  ];
  if (meta.readonly) stripItems.push({ icon: "shield", label: "banner.readonly.title" });

  const nodes = [];
  if (meta.readonly) {
    nodes.push(note({ tone: "gold", icon: "shield", title: "banner.readonly.title", text: "banner.readonly.text" }));
  }
  nodes.push(...renderLayout(blueprint.layout));
  nodes.push(contractsCard(section));

  dom.main.replaceChildren(head,loginPanel(()=>{loginNotice=null;route()},loginNotice),strip(stripItems),...nodes);
  if(api.isConnected()){
    try{const panels=await livePanels(meta.id);if(version!==renderVersion)return;if(panels.length)dom.main.replaceChildren(head,loginPanel(()=>{loginNotice=null;route()},loginNotice),...panels,contractsCard(section));}catch{if(version!==renderVersion)return;dom.main.replaceChildren(head,loginPanel(()=>{loginNotice=null;route()},loginNotice),note({tone:"gold",text:{ar:"تعذر تحميل البيانات الحقيقية",en:"Live data unavailable"}}),...nodes);}
  }
  if(version!==renderVersion)return;

  dom.pageTitle.textContent = t(blueprint.head.title);
  dom.crumb.textContent = t("crumb");
  document.title = t(blueprint.head.title) + " · KORASTINE COMMAND CENTER";

  document.querySelectorAll(".nav-item[data-nav]").forEach(node => {
    if (node.dataset.nav === currentId) node.setAttribute("aria-current", "page");
    else node.removeAttribute("aria-current");
  });

  closeDrawer();
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  dom.main.focus({ preventScroll: true });
}

function route() {
  const raw = (location.hash || "").replace(/^#\/?/, "").split("?")[0];
  const id = raw || DEFAULT_SECTION;
  renderSection(id).catch(error => {
    dom.main.replaceChildren(card({
      title: "state.noData",
      icon: "alert",
      body: [note({ tone: "red", icon: "alert", text: String(error && error.message || error) })]
    }));
  });
}

/* -------------------------------------------------------------- behaviours */

function closeDrawer() {
  dom.app.classList.remove("nav-open");
  dom.menuBtn.setAttribute("aria-expanded", "false");
  dom.scrim.hidden = true;
}

function openDrawer() {
  dom.app.classList.add("nav-open");
  dom.menuBtn.setAttribute("aria-expanded", "true");
  dom.scrim.hidden = false;
}

function showToast(message) {
  dom.toast.textContent = message;
  dom.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { dom.toast.hidden = true; }, 3600);
}

function wire() {
  window.addEventListener("hashchange", route);
  window.addEventListener("admin:refresh", route);
  window.addEventListener("pagehide",()=>{api.clearSession();dom.main.replaceChildren()});
  window.addEventListener("pageshow",async e=>{if(e.persisted){await api.finishGoogle();route()}});

  dom.menuBtn.addEventListener("click", () => {
    if (dom.app.classList.contains("nav-open")) closeDrawer();
    else openDrawer();
  });
  dom.scrim.addEventListener("click", closeDrawer);

  dom.themeBtn.addEventListener("click", () => {
    prefs.theme = prefs.theme === "light" ? "dark" : "light";
    savePrefs();
    applyPrefs();
  });

  document.querySelectorAll(".seg-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const lang = btn.dataset.lang === "en" ? "en" : "ar";
      if (lang === getLang()) return;
      prefs.lang = lang;
      savePrefs();
      applyPrefs();
      renderBanners();
      renderNav(dom.search.value);
      await renderSection(currentId || DEFAULT_SECTION);
    });
  });

  dom.search.addEventListener("input", () => renderNav(dom.search.value));
  dom.search.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      dom.search.value = "";
      renderNav("");
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeDrawer();
  });

  document.addEventListener("admin:locked", event => {
    const capability = event.detail && event.detail.capability;
    showToast(t("state.lockedReason") + (capability ? " · " + capability : ""));
  });

  window.addEventListener("online", () => showToast(t("state.notConnected")));
}

/* -------------------------------------------------------------------- boot */

async function boot() {
  try{await api.finishGoogle()}catch{api.clearSession();loginNotice={ar:"تعذر إكمال دخول Google أو الحساب ليس مشرفًا",en:"Google sign-in failed or account is not an admin"};}
  applyPrefs();
  renderBanners();
  wire();

  dom.ver.textContent = CONFIG.build.label + " · " + CONFIG.build.channel;

  try {
    await preloadTitles();
  } catch (_) {
    /* a section module that fails to load shows its own error state */
  }

  renderNav("");
  await renderSection((location.hash || "").replace(/^#\/?/, "").split("?")[0] || DEFAULT_SECTION);

  const probe = await api.probeSession();
  document.documentElement.dataset.adminReady = "1";
  document.documentElement.dataset.adminState = probe.state;
  window.__KORASTINE_ADMIN__ = {
    version: CONFIG.build.label,
    channel: CONFIG.build.channel,
    sections: REGISTRY.length,
    contracts: api.CONTRACTS.length,
    lang: getLang(),
    theme: prefs.theme,
    connection: api.apiState()
  };

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register("admin-sw.js", { scope: "./" }).catch(() => {});
  }
}

boot();
