# News scheduler Worker

A Cloudflare Worker with a Cron Trigger that dispatches `news-auto-publish.yml`
on `main` every 30 minutes.

Why it exists: GitHub's own scheduler in this repository delivers only a small
fraction of cron fires (measured across 85 workflows and 7 days of runs), so
`news-auto-publish.yml` almost never runs on its schedule and the news feed
goes stale. A Cloudflare cron fires on time. This Worker only triggers the
workflow; it never edits it, and the workflow remains the data side's file.

## What it does on each fire

1. Asks GitHub whether a run of that workflow is already queued or in progress.
   If one is, it does nothing (the workflow's own concurrency group would queue
   a duplicate, and a 7-minute build against a 30-minute cadence has no room
   for overlap).
2. Otherwise `POST /repos/Gn-2eg/korastine-app/actions/workflows/news-auto-publish.yml/dispatches`
   with `{"ref":"main"}` and expects `204`.
3. Logs `news-dispatch` with the outcome. A `403` means the GitHub token lacks
   Actions: write; a `422` means the workflow stopped declaring
   `workflow_dispatch`.

`ref: main` is required, not cosmetic: the workflow's `publish` job is gated on
`github.ref == 'refs/heads/main'`, so any other ref builds but never publishes.

## Deploy

```sh
CF_API_TOKEN=... GH_ACTIONS_TOKEN=... ./workers/news-scheduler/deploy.sh
```

The account id is read from the Cloudflare token, so nothing else has to be
looked up. `SUBDOMAIN=1` also enables the `workers.dev` URL, which is only used
for the manual `POST /run` test. `DRY_RUN=1` prints the requests and sends
nothing.

Secrets: `GITHUB_TOKEN` (fine-grained PAT, this repository only, Actions: Read
and write), optional `TRIGGER_KEY` for the manual run.

## Tests

```sh
node workers/news-scheduler/test.mjs   # 13 cases, no network
node scripts/qa-news-scheduler.mjs     # the above plus the workflow contract
```
