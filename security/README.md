# Security hardening (branch `qa/security-hardening-instinct`)

What exists here, and what each piece proves.

| File | Purpose |
| --- | --- |
| `scripts/security-policies.mjs` | The only place a CSP or referrer policy is written. Every page, the SEO generator and the proxy configuration take their values from it. |
| `scripts/qa-security-headers.mjs` | Fails when a page, the generator or `security/cloudflare/response-headers.json` drifts from those values, when runtime code grows an `eval`/`document.write`/inline-handler sink, when a secret pattern appears, or when a header the baseline requires disappears. Writes `security-report.json`. |
| `scripts/qa-security-browser.mjs` | Serves the repository on 127.0.0.1 and drives it with Playwright: zero CSP violations on every route, a hostile team name in the data files stays text, and `/login/` + `/admin/` are still frameable with scripting off. Writes `qa-security-browser.json` and screenshots. |
| `security/headers-baseline.json` | What the live site is expected to send. `mode: pages-only` records that GitHub Pages sends no hardening headers; flipping it to `proxied` makes the audit enforce all of them. |
| `security/cloudflare/response-headers.json` | Ten Cloudflare Free Transform Rules that add every missing header, the values to paste, what is deliberately omitted and why, the certificate-renewal caveat, and the rollback. |

## What GitHub Pages can and cannot do

Pages serves files only; it cannot attach response headers, and `_headers` is inert there.

Achievable on Pages alone, as `<meta>` tags (shipped in this branch):

- `Content-Security-Policy` for everything except `frame-ancestors`, `report-uri` and `report-to`, which browsers ignore inside `<meta>`.
- `Referrer-Policy` through `<meta name="referrer">`.

Not achievable on Pages, at any price, because no HTML mechanism exists for them: `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `Cross-Origin-Embedder-Policy`, and the header form of `Content-Security-Policy` with `frame-ancestors`.

Consequence: securityheaders.com reads headers only, so it keeps scoring F on Pages alone no matter how good the meta policies are. The meta policies are real protection for browsers; they are simply invisible to that scanner. The grade only moves when a proxy in front adds the headers, which is what `security/cloudflare/` prepares.

## Running the checks

```bash
node scripts/qa-security-headers.mjs              # static + live, no browser needed
npm install --no-save --package-lock=false playwright@1.56.1
node scripts/qa-security-browser.mjs              # needs Chrome or Chromium
```

Both exit non-zero only on a real regression, so they can join GUARDIAN 360 without turning a known Pages limitation into a red build.
