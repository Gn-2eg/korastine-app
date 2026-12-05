# GUARDIAN 360 — merging the security checks without doing anything twice

Two branches touch GUARDIAN 360:

- `qa/guardian360-public-browser-security-2026-12-04` adds `scripts/guardian360-passive-security.mjs` (secret patterns, header reading).
- `qa/security-hardening-instinct` (this branch) adds one line to `scripts/guardian360.mjs` and three suites: `qa-security-headers.mjs`, `qa-security-browser.mjs`, `qa-security-sources.mjs`, plus `qa-cache-consistency.mjs` and `qa-prod-security.mjs` outside Guardian.

## What overlaps, and what does not

| Check | `guardian360-passive-security.mjs` | `qa-security-headers.mjs` | Keep |
| --- | --- | --- | --- |
| Secret patterns in tracked files | yes | yes | **one of them** |
| Live response headers | yes, reads them | yes, compares them with `security/headers-baseline.json` and fails on regression | **`qa-security-headers.mjs`** (the baseline comparison is the part that catches a change) |
| Page policy matches `scripts/security-policies.mjs` | no | yes | headers suite |
| `security/cloudflare/response-headers.json` matches the policy | no | yes | headers suite |
| Runtime sinks (`eval`, `new Function`, `javascript:`, inline handlers) | no | yes | headers suite |
| Framing + CSP violations over 9 routes | no | no (separate suite) | `qa-security-browser.mjs` |
| 11 interactive flows on Chromium and WebKit | no | no (separate suite) | `qa-security-flows.mjs` |
| Real primary and fallback sources under the CSP | no | no (separate suite) | `qa-security-sources.mjs` |
| Edge cache vs Service Worker | no | no (separate suite) | `qa-cache-consistency.mjs` |

So exactly one thing is duplicated: the secret scan. When the two branches meet, delete the secret scan from whichever file is kept for the header read — which is `qa-security-headers.mjs`, because it also does the baseline comparison — or delete `guardian360-passive-security.mjs` entirely if its header read adds nothing else.

## What to run inside GUARDIAN 360, and what to leave in CI

`scripts/guardian360.mjs` keeps exactly one added line:

```js
run("security-headers", ["scripts/qa-security-headers.mjs"], 120000)
```

Measured cost of each check (not estimated):

| Check | What it touches | Cost |
| --- | --- | --- |
| `qa-security-headers.mjs` | local files, then 3 HTTP requests to the live site (or none with `--offline`) | ~2 s |
| `qa-security-browser.mjs` | one Chromium, 9 routes | 60–90 s |
| `qa-security-flows.mjs` | Chromium + WebKit, local server, no external network | ~90 s |
| `qa-security-sources.mjs` | 17 live requests to the real providers | ~5 s |
| `qa-cache-consistency.mjs` | Chromium, local origin + simulated edge | ~5 s |
| `qa-prod-security.mjs` | live site only; run after activation | ~12 s |

Recommendation: Guardian runs the cheap static-and-headers check. The browser, flows, sources and cache suites run in `.github/workflows/qa-security-hardening.yml` where a slow job costs nothing, and `qa-prod-security.mjs` runs from its own manual workflow after activation. No new external service, no Supabase or Cloudflare quota, no duplicate pass over the same files.
