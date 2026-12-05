# Cloudflare cache rules for KORASTINE — handover

For the assistant who owns the Cloudflare zone. Nothing here is applied by the
security branch; this file is the specification plus the evidence behind it.

## The failure this prevents

GitHub Pages sends `cache-control: max-age=600` on **every** file, including the
data files (measured 2026-12-05: `/egypt-fixtures.json`, `/`, `/app.js?v=239` and
`/sw.js` all return `max-age=600`). Cloudflare treats `.json` as a static file
extension, so on the default configuration the edge starts caching
`/egypt-fixtures.json`, `/scoreboards/YYYYMMDD.json`, `/provider-data/*.json`
and `/tv.json` for up to ten minutes.

The site refreshes scores every few seconds. The Service Worker deliberately
leaves those data paths alone (`sw.js` returns early for
`/(fixtures|egypt-fixtures|tv|tables)\.json`, `/scoreboards(-slim)/YYYYMMDD.json`,
`/logos/mirror-index.json` and `/provider-data/*.json`), so once the edge caches
them the app has **no** way to see fresh data: the request goes out, the edge
answers `200 OK` with a ten-minute-old body, and nothing in the page can tell.
That is the silent break: not an error, just results that stop moving.

## Rules to create (Cache Rules, in this order)

Order matters: a later rule cannot override an earlier one, so the bypasses come
first.

| # | Name | Expression | Setting |
| --- | --- | --- | --- |
| 1 | Bypass live data | `(ends_with(http.request.uri.path, ".json"))` | Cache eligibility: **Bypass cache** |
| 2 | Bypass documents and worker | `(http.request.uri.path eq "/" or ends_with(http.request.uri.path, ".html") or ends_with(http.request.uri.path, ".webmanifest") or ends_with(http.request.uri.path, "sw.js") or ends_with(http.request.uri.path, "admin-sw.js"))` | Cache eligibility: **Bypass cache** |
| 3 | Long cache for versioned assets | `(ends_with(http.request.uri.path, ".png") or ends_with(http.request.uri.path, ".webp") or ends_with(http.request.uri.path, ".jpg") or ends_with(http.request.uri.path, ".svg") or ends_with(http.request.uri.path, ".css") or ends_with(http.request.uri.path, ".js") or ends_with(http.request.uri.path, ".woff2"))` | Edge TTL: **1 year**; Browser TTL: **1 year**; Cache eligibility: Eligible |
| 4 | Never cache anything else | `true` | Cache eligibility: **Bypass cache** |

Why each one:

1. `.json` is the whole live-data surface, and the rule is one line so nothing
   gets missed when a new data file appears.
2. `sw.js` must never be cached at the edge. A cached worker delays the release
   for as long as the TTL, and the browser keeps serving the old app shell from
   its own cache on top of that. `index.html` and `/` are bypassed for the same
   reason for first-time visitors, who have no Service Worker yet.
3. `app.js?v=239` and friends change their URL with every release, and logo
   paths under `logos/mirror/<hash>.png` are content-addressed, so a one-year
   TTL can never serve a stale file. This is where the speed comes from: the
   shell assets and logos stop hitting GitHub Pages at all.
4. Everything else (JSON that does not match, query-string APIs, error pages)
   stays uncached. Cloudflare's default is already "cache static extensions
   only", so rule 4 is the guard rail, not the mechanism.

If the plan's cache-rule limit is smaller than four, merge 1 and 2 into one
bypass expression. Never drop 1 or 2.

## Interaction with the Service Worker (both caches, one rule)

Two caches exist and they must not disagree:

- **Edge** caches only immutable, versioned assets (rule 3).
- **Service Worker** precaches the app shell under a versioned cache name
  (`korastine-app-integrated-release-N`) and serves `/` from that shell, and it
  never caches the data paths.

They agree because each owns a different set: the edge never holds HTML or data,
the worker never holds data, and both hold the same versioned assets. A deploy
therefore takes effect as soon as the browser fetches the new `sw.js` (bypassed
at the edge) and the new HTML (bypassed at the edge) — no TTL anywhere in the
path can hold back a release or a score.

`scripts/qa-cache-consistency.mjs` proves this: it runs the real Service Worker
against a local origin behind a simulated edge, changes a data file and an HTML
file, and asserts the change is visible on the next load. It also runs the same
scenario with the *default* Cloudflare behaviour (cache `.json` for 600 s) and
asserts the data goes stale, so the test is shown to detect the failure it is
guarding against.

## Verification once the proxy is live

```bash
curl -sSI https://korastine.de5.net/egypt-fixtures.json | grep -i 'cf-cache-status\|cache-control'
# expected: cf-cache-status: BYPASS (or DYNAMIC), cache-control: max-age=600 from the origin
curl -sSI https://korastine.de5.net/sw.js | grep -i cf-cache-status
# expected: BYPASS
curl -sSI https://korastine.de5.net/app-512.png | grep -i 'cf-cache-status\|cache-control'
# expected: HIT on the second request, cache-control: max-age=31536000
```

`node scripts/qa-prod-security.mjs` runs the same three checks, plus the header
and clickjacking checks, and prints one PASS/FAIL line per item.

## Rollback

Set rule 1 and 2 to "Eligible" is never needed; to disable caching entirely,
delete rules 3 and 4 and set a single rule `true` → Bypass cache. The site then
behaves exactly as it does today, behind the proxy.
