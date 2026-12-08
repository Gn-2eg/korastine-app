# Fixtures trigger

GitHub's scheduler is not dependable enough for this repository. `fixtures.yml` declares a
five-minute cron (`3-58/5 6-21 * * *`) and fired twice on 2026-12-08, at 06:14Z and 07:41Z.
`fixtures.json` therefore stayed frozen at `06:14:15Z` while the upstream was publishing live
minutes, and the freshness gate had nothing fresh to publish. The visitor's page hid it,
because the page pulls the live proxy, but the published snapshot is what the gate and the
prediction catalog read.

This Worker replaces the scheduler, not the workflow. It runs on a Cloudflare cron, reads
public state, and dispatches `fixtures.yml` when the published snapshot is genuinely stale.

## What it decides

State it reads, all public, no token needed:

- `https://api.github.com/repos/Gn-2eg/korastine-app/actions/workflows/fixtures.yml/runs?per_page=10`
- `https://raw.githubusercontent.com/Gn-2eg/korastine-app/main/fixtures.json` (its `updatedAt`)

`fixtures.json` `updatedAt` is written by our own fetch (`new Date().toISOString()` in
`scripts/fetch-fixtures.mjs`), so its age is exactly "how long since the pipeline refreshed".
That is the signal this trigger acts on, and it is the one signal that is genuinely ours to
trust.

Decision order (`decide()` in `src/index.mjs`, covered by the self-test):

1. A run is queued or in progress -> skip, `run-in-progress`.
2. Snapshot age at or under `STALE_MINUTES` (default 12) -> skip, `fresh`.
3. A `workflow_dispatch` run started within `DISPATCH_COOLDOWN_MINUTES` (default 10) -> skip, `cooldown`.
4. Otherwise -> dispatch `fixtures.yml` on `REF`.
5. An unreadable snapshot stamp -> dispatch anyway, `no-stamp`, and report unhealthy.

`ok` in the health payload means the snapshot is readable and no older than `MAX_AGE_MINUTES`
(default 60). It is a health signal for a monitor, not a gate.

## Files

- `src/index.mjs` decision logic (pure, no network) plus the Worker: `scheduled()` for the cron, `GET /health` for the state.
- `wrangler.toml` name, entry, cron trigger, vars.
- `scripts/fixtures-trigger-dryrun.mjs` (repo root scripts) dry run and self-test.

## Dry run, before any secret exists

```
node scripts/fixtures-trigger-dryrun.mjs              # real state, prints the decision
node scripts/fixtures-trigger-dryrun.mjs --json       # machine readable
node scripts/fixtures-trigger-dryrun.mjs --self-test  # six cases, no network
```

Against the state on 2026-12-08 it printed `snapshot 2026-12-08T06:14:15.490Z (537 min old)`,
`last run #48012757064 schedule success at 2026-12-08T07:41:07Z`, `decision DISPATCH (stale),
ok=false`, and sent nothing. That is the exact condition that froze publication, detected
without a token.

## Deploy

Nothing here is deployed. Two routes, pick one.

### A. Dashboard, no API token

1. Cloudflare dashboard, Workers & Pages, Create, Worker. Name it `korastine-fixtures-trigger`.
2. Edit code, replace the template with `src/index.mjs`, and Deploy.
3. Settings, Triggers, Cron Triggers, Add Cron Trigger: `*/5 * * * *`. Cron runs in UTC.
4. Settings, Variables and Secrets, Add, type Secret, name `GITHUB_TOKEN`, value the token from
   the section below. Add plain variables `REPO`, `REF`, `WORKFLOW_FILE`, `STALE_MINUTES`,
   `DISPATCH_COOLDOWN_MINUTES`, `MAX_AGE_MINUTES` if you want to override the defaults in
   `wrangler.toml`.
5. Open `https://korastine-fixtures-trigger.<account-subdomain>.workers.dev/health` and confirm
   it returns JSON with `"ok": true` once the snapshot is fresh.

### B. wrangler, with a Cloudflare API token

From this directory:

```
npx wrangler deploy
npx wrangler secret put GITHUB_TOKEN
```

The API token needs these permissions, as they are named in the Cloudflare dashboard under
My Profile, API Tokens, Create Token, Custom token:

- Account, Workers Scripts, Edit
- Account, Account Settings, Read
- Zone, Workers Routes, Edit (only if you attach a route to a zone; the docs list the
  zone-scoped form as Workers Routes Write)

Set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in the shell before deploying.

## The GitHub token the Worker holds

The Worker needs it only to call `POST /repos/Gn-2eg/korastine-app/actions/workflows/fixtures.yml/dispatches`.

Fine-grained personal access token, GitHub, Settings, Developer settings, Personal access
tokens, Fine-grained tokens, Generate new token:

- Repository access: Only select repositories, `Gn-2eg/korastine-app`
- Permissions: Actions, Read and write. Metadata, Read-only, is added automatically.
- Expiration: 90 days, and note the renewal date somewhere it will be seen.

The reads the trigger does (`/health`, the dry run) need no token at all. With a token the runs
list is read with the higher authenticated rate limit, which matters because the cron reads it
every five minutes.

## Monitoring

Point an uptime monitor at `/health`, expecting HTTP 200 and `"ok": true`. A failing monitor
means the snapshot is older than `MAX_AGE_MINUTES`, which is the condition that froze
publication on 2026-12-08. The payload also carries `lastRun` and `lastDispatchAt`, so a
monitor can show whether dispatches are happening and whether the workflow keeps failing.

## Bounds and what it does not do

- It does not touch match data, the schema, the merge logic, or the freshness gate.
- It dispatches the existing workflow only; the workflow still does the fetching and committing.
- A dispatch at most every `DISPATCH_COOLDOWN_MINUTES`, and never while a run is in flight.
- Cron expressions are UTC and weekdays are 1=Sunday through 7=Saturday on Cloudflare.
