#!/bin/sh
# Deploy the KORASTINE news scheduler Worker to the existing Cloudflare account.
#
# One command, once the two tokens exist:
#   CF_API_TOKEN=... GH_ACTIONS_TOKEN=... ./workers/news-scheduler/deploy.sh
#
# Reads (all optional, shown with defaults):
#   CF_API_TOKEN     Cloudflare API token, account-scoped, Workers Scripts: Edit
#   GH_ACTIONS_TOKEN GitHub fine-grained PAT, Gn-2eg/korastine-app, Actions: write
#   SCRIPT_NAME      korastine-news-scheduler
#   CRON             */30 * * * *
#   TRIGGER_KEY      optional; if set, POST /run with x-trigger-key dispatches once
#   SUBDOMAIN        1 to also enable the workers.dev URL (used for the manual test)
#   DRY_RUN          1 to print the requests and send nothing
set -eu
cd "$(dirname "$0")"

SCRIPT_NAME="${SCRIPT_NAME:-korastine-news-scheduler}"
CRON="${CRON:-*/30 * * * *}"
DRY_RUN="${DRY_RUN:-0}"
SUBDOMAIN="${SUBDOMAIN:-0}"
API=https://api.cloudflare.com/client/v4

need() { test -n "${1:-}" || { echo "missing $2" >&2; exit 2; }; }
need "${CF_API_TOKEN:-}" CF_API_TOKEN
need "${GH_ACTIONS_TOKEN:-}" GH_ACTIONS_TOKEN

say() { printf '%s\n' "$*"; }
run() {
  if [ "$DRY_RUN" = 1 ]; then say "[dry-run] $*"; return 0; fi
  "$@"
}

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# 1. Account id, from the token itself. Nothing to ask George for.
if [ "$DRY_RUN" = 1 ] && [ -z "${ACCOUNT_ID:-}" ]; then
  ACCOUNT_ID=DRYRUN
else
  curl -sS -H "Authorization: Bearer $CF_API_TOKEN" "$API/accounts" -o "$tmp/accounts.json"
  ACCOUNT_ID="${ACCOUNT_ID:-$(node -e 'const d=require(process.argv[1]);const a=(d.result||[])[0];if(!d.success||!a){console.error(JSON.stringify(d.errors||d));process.exit(1)}process.stdout.write(a.id)' "$tmp/accounts.json")}"
fi
say "account: $ACCOUNT_ID"

# 2. Upload the module. metadata.main_module must name the module part.
printf '{"main_module":"worker.mjs","compatibility_date":"2026-12-01"}' > "$tmp/meta.json"
run curl -sS -X PUT "$API/accounts/$ACCOUNT_ID/workers/scripts/$SCRIPT_NAME" \
  -H "Authorization: Bearer $CF_API_TOKEN" \
  -F "metadata=@$tmp/meta.json;type=application/json" \
  -F "worker.mjs=@worker.mjs;type=application/javascript+module" \
  -o "$tmp/upload.json"
if [ "$DRY_RUN" != 1 ]; then
  node -e 'const d=require(process.argv[1]);if(!d.success){console.error(JSON.stringify(d.errors));process.exit(1)}' "$tmp/upload.json"
  say "uploaded $SCRIPT_NAME"
fi

# 3. GitHub token as a Worker secret. Never echoed, never written to disk.
run curl -sS -X PUT "$API/accounts/$ACCOUNT_ID/workers/scripts/$SCRIPT_NAME/secrets" \
  -H "Authorization: Bearer $CF_API_TOKEN" \
  -F "name=GITHUB_TOKEN" -F "text=$GH_ACTIONS_TOKEN" -F "type=secret_text" \
  -o "$tmp/secret.json"
if [ "$DRY_RUN" != 1 ]; then
  node -e 'const d=require(process.argv[1]);if(!d.success){console.error(JSON.stringify(d.errors));process.exit(1)}' "$tmp/secret.json"
  say "secret GITHUB_TOKEN set"
fi

if [ -n "${TRIGGER_KEY:-}" ]; then
  run curl -sS -X PUT "$API/accounts/$ACCOUNT_ID/workers/scripts/$SCRIPT_NAME/secrets" \
    -H "Authorization: Bearer $CF_API_TOKEN" \
    -F "name=TRIGGER_KEY" -F "text=$TRIGGER_KEY" -F "type=secret_text" \
    -o "$tmp/key.json"
  if [ "$DRY_RUN" != 1 ]; then
    node -e 'const d=require(process.argv[1]);if(!d.success){console.error(JSON.stringify(d.errors));process.exit(1)}' "$tmp/key.json"
    say "secret TRIGGER_KEY set"
  fi
fi

# 4. The cron trigger. This is the whole point: a scheduler that actually fires.
printf '{"crons":["%s"]}' "$CRON" > "$tmp/crons.json"
run curl -sS -X PUT "$API/accounts/$ACCOUNT_ID/workers/scripts/$SCRIPT_NAME/schedules" \
  -H "Authorization: Bearer $CF_API_TOKEN" \
  --data-binary "@$tmp/crons.json" -o "$tmp/schedules.json"
if [ "$DRY_RUN" != 1 ]; then
  node -e 'const d=require(process.argv[1]);if(!d.success){console.error(JSON.stringify(d.errors));process.exit(1)}console.log("cron:",JSON.stringify(d.result.schedules))' "$tmp/schedules.json"
fi

# 5. Optional workers.dev URL so the manual /run test has somewhere to go.
if [ "$SUBDOMAIN" = 1 ]; then
  run curl -sS -X PUT "$API/accounts/$ACCOUNT_ID/workers/scripts/$SCRIPT_NAME/subdomain" \
    -H "Authorization: Bearer $CF_API_TOKEN" \
    --data '{"enabled":true,"previews_enabled":false}' -o "$tmp/sub.json"
  if [ "$DRY_RUN" != 1 ]; then
    node -e 'const d=require(process.argv[1]);if(!d.success)console.error(JSON.stringify(d.errors));else console.log("subdomain:",d.result.subdomain||d.result)' "$tmp/sub.json"
  fi
fi

say "done: $SCRIPT_NAME on cron $CRON"
