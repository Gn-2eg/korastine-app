# Cloudflare cache rules for KORASTINE — handover (v2, corrected)

For the assistant who owns the Cloudflare zone. Nothing here is applied by the
security branch. The machine-readable copy is `cache-rules.json` in this folder;
`response-headers.json` holds the Transform Rules.

## Correction to v1 of this file

v1 said Cloudflare caches `.json` by default. **That was wrong.** Cloudflare's
default cache behaviour page states plainly: "The Cloudflare CDN does not cache
HTML or JSON by default." The default cached-extension list is static files
(`js`, `css`, `png`, `webp`, `svg`, `ico`, `woff2`, `xml`, `pdf`, `zip`, …) plus
`robots.txt`. So on the default configuration the data files are **not** cached at
the edge, and the "ten-minute freeze" I described does not happen by itself.

What the defaults *do* leave open, and what these rules close:

1. A future "Cache Everything" rule, a Page Rule, or an edge worker that makes
   `.json` eligible would freeze the results, silently, with `200 OK`.
2. The zone-level Browser Cache TTL can raise a short origin TTL. GitHub Pages
   sends `max-age=600` on every file; if the zone setting is left on a numeric
   default, a returning visitor can hold the HTML shell for longer than that.
3. A long TTL on a file whose name does not change with its content pins a stale
   copy in caches that cannot be purged from the browser.
4. A cached `sw.js` delays a release by its whole TTL, with the old app shell
   served on top of it.

## The five rules, and why order cannot break them

Cloudflare evaluates Cache Rules in order and applies the first match, and the
Free plan allows 10. Instead of relying on that, every expression below is
written so that **no URL can match two rules**:

| # | Name | Matches | Cache | Edge TTL | Browser TTL |
| --- | --- | --- | --- | --- | --- |
| 1 | Immutable versioned and hashed assets | `.js`/`.css` **with `?v=`** in the query, or `/logos/mirror/*`, or `/logos/thumb-v2/*` | eligible | 1 year (override) | 1 year (override) |
| 2 | Live data | `*.json` | bypass | — | — |
| 3 | Documents, worker, crawler files | `/`, `*.html`, `*.webmanifest`, `sw.js`, `admin-sw.js`, `/robots.txt`, `/sitemap.xml` | bypass | — | — |
| 4 | Other static files | images, fonts, `.js`/`.css` **without** `?v=`, excluding the hashed paths | eligible | respect origin (600 s) | respect origin (600 s) |
| 5 | Everything else | `true` | bypass | — | — |

Rule 1 requires a version query or a hashed path; rule 4 explicitly excludes both,
and excludes the two workers. Rules 2 and 3 match extensions that rules 1 and 4
never match. Whichever way an overlap would be resolved, no URL can receive a
cache setting meant for another.

Rule 1 is the only place a long TTL appears, and only for URLs that change when
the content changes: `app.js?v=239` becomes `?v=240` on release, and the mirrored
logos are named by the hash of their bytes. Everything whose name survives a
content change stays at the origin's ten minutes.

## Browser TTL, reviewed

| Response | Browser TTL | Why |
| --- | --- | --- |
| versioned / hashed assets | 1 year | the URL is the version; a change is a new URL |
| other static files | respect origin (600 s) | same behaviour as today without the proxy; renaming the file is the fix if one must change |
| HTML, JSON, workers | **cannot be set here** | Cloudflare exposes Browser TTL only when a rule marks the response *eligible*. These are bypassed, so the header has to come from a Transform Rule. |
| everything else | — | not cached |

That gap is closed in `response-headers.json` rule 5, which sets
`cache-control: no-cache, must-revalidate` on `/`, `*.html`, `*.json`,
`*.webmanifest`, `sw.js` and `admin-sw.js`. The seven "always" security headers
were consolidated into one Transform Rule to make room, because the Free plan
allows 10 Transform Rules and the previous layout used all ten.

Two independent safety nets remain: the app fetches every data file with
`cache: "no-store"`, so the browser cache is never consulted for live numbers,
and `sw.js` keeps data paths out of the Service Worker cache entirely.

**Also pin the zone-level Browser Cache TTL to "Respect Existing Headers"**, so
Cloudflare does not raise the origin's 600 s on the responses this design leaves
alone. Verify with `curl -sSI … | grep -i cache-control`.

## Plan limits that shaped this

- Cache Rules: 10 on Free (this file uses 5).
- Transform Rules: 10 on Free (response-headers.json uses 5).
- **Minimum Edge Cache TTL override on Free is 2 hours.** A shorter edge TTL is
  not expressible, which is why rule 4 says "respect origin" instead of a number.

## Service Worker interaction

The edge holds only immutable assets. The worker holds the app shell under a
versioned cache name and never holds a data file. They agree because each owns a
different set, and a deploy takes effect as soon as the browser fetches the new
`sw.js` and HTML, both of which are bypassed at the edge.

`scripts/qa-cache-consistency.mjs` proves it: real `sw.js` in Chromium, local
origin behind a simulated edge, a data file and an HTML file changed on the
origin, then the next load is checked. With these rules: 10/10 (data fresh, HTML
fresh, worker holds no data, versioned asset served from the edge on the second
request). The control run models the misconfiguration this design prevents — a
rule that makes `.json` and `.html` eligible — and shows both going stale, so a
green run means the test can tell the difference.

## Verification once the proxy is live

```bash
curl -sSI https://korastine.de5.net/egypt-fixtures.json | grep -iE 'cf-cache-status|cache-control'
# expect: BYPASS or DYNAMIC, cache-control: no-cache, must-revalidate
curl -sSI https://korastine.de5.net/sw.js | grep -i cf-cache-status          # BYPASS or DYNAMIC
curl -sSI https://korastine.de5.net/app-512.png | grep -iE 'cf-cache-status|cache-control'
# second request: HIT, max-age=600
curl -sSI 'https://korastine.de5.net/app.js?v=239' | grep -i age            # HIT with a long age
node scripts/qa-prod-security.mjs --expect-proxy
```

## Rollback

Delete rules 1–4 and keep a single rule `true` → bypass. The site then behaves as
it does today behind the proxy: nothing cached at the edge, nothing stale.
