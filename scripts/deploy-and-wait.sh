#!/usr/bin/env bash
# Last step of daily-sync.yml: deploy dev.rol.church and rol.church, and wait for the result.
#
#   CHANGED=true  new synced data was pushed to main
#   otherwise     deploys only if the last dev or prod deploy failed (a retry)
#
# Fails when the deploy fails, so the sync run is red too. Needs GH_TOKEN
# (actions: write, deployments: read) and GITHUB_REPOSITORY. Docs: docs/alerts.md
set -euo pipefail
REPO="${GITHUB_REPOSITORY:?}"
WAIT_MINUTES="${WAIT_MINUTES:-15}"

# Result of the newest deployment to an environment: success, failure, in_progress, …
last_state() {
  local id
  id=$(gh api "repos/$REPO/deployments?environment=$1&per_page=1" --jq '.[0].id // empty')
  [ -n "$id" ] || { echo none; return; }
  gh api "repos/$REPO/deployments/$id/statuses?per_page=1" --jq '.[0].state // "none"'
}

if [ "${CHANGED:-}" != "true" ]; then
  dev=$(last_state dev); prod=$(last_state production)
  echo "No new data. Last deploy: dev.rol.church $dev, rol.church $prod"
  case "$dev $prod" in
    *failure*|*error*) echo "The last deploy failed: trying again" ;;
    *) exit 0 ;;
  esac
fi
[ "${DRY_RUN:-}" != "1" ] || { echo "DRY RUN: would deploy now"; exit 0; }

# GitHub doesn't say which run a dispatch started: it's the first dispatched run with a new id
newest() { gh api "repos/$REPO/actions/workflows/deploy.yml/runs?event=workflow_dispatch&per_page=1" --jq '.workflow_runs[0].id // 0'; }
before=$(newest)
# (pushes made with GITHUB_TOKEN don't start other workflows, so start it here)
gh workflow run deploy.yml -R "$REPO" --ref main -f target=both
run=$before
for _ in $(seq 1 30); do
  sleep 3
  run=$(newest)
  [ "$run" = "$before" ] || break
done
[ "$run" != "$before" ] || { echo "ERROR: the Deploy site run never started"; exit 1; }
url="https://github.com/$REPO/actions/runs/$run"
echo "Deploying dev.rol.church and rol.church: $url"

end=$((SECONDS + WAIT_MINUTES * 60))
while [ $SECONDS -lt $end ]; do
  # A hiccup while asking is not a failed deploy: ask again
  result=$(gh api "repos/$REPO/actions/runs/$run" --jq '"\(.status) \(.conclusion)"' || echo "unknown")
  case "$result" in
    "completed success") echo "SUCCESS: both sites are updated"; exit 0 ;;
    "completed cancelled") echo "The deploy was cancelled (a newer one replaced it, or by hand): $url"; exit 0 ;;
    completed*) echo "ERROR: the website did not update (${result#completed }). See $url"; exit 1 ;;
  esac
  sleep 10
done
echo "ERROR: the deploy was not finished after $WAIT_MINUTES minutes. See $url"
exit 1
