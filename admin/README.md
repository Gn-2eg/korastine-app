# KORASTINE COMMAND CENTER

The admin interface for كورهسطين / KORASTINE, in `admin/`.

It is a static, dependency-free interface: plain ES modules the browser loads
directly, no build step, no bundler, no framework, no external runtime. The
public site is not touched by it in any way.

```
admin/
  index.html          shell: CSP, brand fonts, one module entrypoint
  admin.css           design system (green / navy / gold, RTL + LTR, dark + light)
  admin-sw.js         pass-through worker scoped to /admin/ so the PWA shell
                      can never serve a stale admin page
  package.json        type: module, so Node can import the same files in QA
  js/
    app.js            preferences, navigation, hash routing, banners
    registry.js       section ids, groups and icons (navigation only)
    i18n.js           chrome strings, t(), L() for inline bilingual labels
    ui.js             hyperscript, icons, components
    render.js         blueprint renderer (the layout vocabulary)
    api.js            contracts, session probe, the mutation gate
    config.js         deployment config: apiBase and capabilities (empty)
    sections/*.js     one file per nav group: the actual screens
scripts/qa-admin-command-center.mjs   the QA suite
```

## Screens

| Group | Screens |
| --- | --- |
| Overview | Dashboard (platform health, services, incidents) |
| Guardian | Guardian 360 (read-only), Guardian AI, Auto-repair, Emergency |
| Content & matches | Matches, Competitions, Logos, Live monitoring, Content & SEO |
| People | Users, Technical support |
| Growth | Notifications, Analytics, Ads, Predictions, Streaming & rights |
| Data | Data sources, Backups & audit log, Scheduling & flags |
| Platform & security | Performance, Cybersecurity, Simulation lab, Settings |

## The two rules the interface is built around

**1. Nothing is invented.** With no admin API configured, every section shows
its own state - "not connected", "awaiting link", an empty table with a real
column header - and no number, row or status appears anywhere. There is no
demo mode, no fixture data and no sample figure in this directory. The QA suite
fails the build if a KPI carries a value, if a table ships rows, or if any
metric value is invented.

**2. Nothing mutates.** Every write goes through `api.request()`, which throws
`AdminLocked` unless the server granted that exact capability in
`GET /api/admin/session`. `config.js` ships `capabilities: {}` and cannot grant
one. Buttons are rendered locked, with `aria-disabled`, and explain why on
click. Reads (`read: true`) need no capability but still do nothing until the
section is connected.

## Connecting a section

1. Serve the admin API and set `apiBase` in `js/config.js`.
2. Implement `GET /api/admin/session` returning `{ capabilities: { ... } }`,
   where each key is a contract id from `js/api.js` (for example
   `"matches.update": true`).
3. Each screen fills in when its contracts answer. The layout does not change.

Contract ids are the agreement between this interface and the server. There are
54 of them, listed in `js/api.js`; every screen lists the contracts it consumes at the
bottom of its page, with method, path and state.

## Ownership boundary

Guardian 360, Supabase, storage, monitoring and security belong to a separate
workstream. This interface consumes six Guardian contracts
(`guardian.status`, `guardian.incidents`, `guardian.coverage`,
`guardian.identities`, `guardian.ai.threads`, and `guardian.ai.ask`, which is
gated like any other write) and writes none of their data. It does not touch:

- `supabase/` and `docs/guardian360-storage-schema.sql`
- `scripts/guardian360*.mjs`, `scripts/qa-guardian*.mjs`, `scripts/data-guardian.mjs`
- `.github/workflows/*guardian*.yml`
- any database table, and the permissions system

## Deployment rules

- `admin/` is a new path. No existing file of the public site is modified, so
  the site's features, design and speed are unchanged.
- No merge to `main` and no deploy to `korastine.de5.net` before the
  integration review. GitHub Pages on this repository **is** the official site
  (`CNAME` + `.nojekyll`), so a Pages preview of a branch would change the
  public site. Do not use Pages for previews.
- The admin page is `noindex, nofollow` and sends no referrer.

## QA

```bash
node scripts/qa-admin-command-center.mjs                 # structure + browser
node scripts/qa-admin-command-center.mjs --no-browser    # structure only (CI)
node scripts/qa-admin-command-center.mjs --screenshots /tmp/shots
```

The suite imports the same modules the browser loads and checks registry
agreement, bilingual completeness, the layout vocabulary, contract references,
the mutation gate, the absence of fabricated data, the CSP and isolation, the
design tokens and the spec coverage. With Chrome available it also serves
`admin/` and opens all 24 routes, asserting the rendered DOM.

## Design

Green `#35e07d`, gold `#f3c455` and a navy ramp from `#040b14` to `#1b3d63`,
matching the public site's palette so the two surfaces read as one product.
Dark is the default; `html[data-theme="light"]` redefines the surface tokens.
Layout uses logical properties (`inset-inline-start`, `border-inline-end`), so
`dir="rtl"` and `dir="ltr"` need no separate stylesheet. Breakpoints at 1180px,
900px (drawer navigation) and 620px.
