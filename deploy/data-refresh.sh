#!/usr/bin/env bash
# Daily source check for the Landmine Atlas, run by /etc/cron.d/mines-krg-data
# (installed from deploy/mines-krg-data.cron). Runs scripts/check-sources.mjs in a
# throwaway node container with the app mounted read-only; results go to /var/lib/mines-krg.
#
# Optional alerts: put MINES_KRG_ALERT_WEBHOOK=<Discord webhook URL> in
# /root/mines-krg/.env.data-refresh — a message is posted only when the findings change.
set -uo pipefail

APP=/root/mines-krg
STATE=/var/lib/mines-krg
mkdir -p "$STATE/incoming"

exec 9>"$STATE/.lock"
flock -n 9 || { echo "$(date -u +%FT%TZ) previous run still going, skipping"; exit 0; }

# shellcheck disable=SC1091
[ -f "$APP/.env.data-refresh" ] && . "$APP/.env.data-refresh"

previous=$(cat "$STATE/attention.txt" 2>/dev/null || true)

docker run --rm --name mines-krg-source-check \
  -v "$APP":/app:ro -v "$STATE":/state -w /app \
  node:24-alpine node scripts/check-sources.mjs --incoming /state/incoming --status /state/status.json
rc=$?
if [ $rc -ne 0 ]; then
  echo "$(date -u +%FT%TZ) check failed (exit $rc)"
  exit $rc
fi

current=$(cat "$STATE/attention.txt")
if [ -n "$current" ] && [ "$current" != "$previous" ] && [ -n "${MINES_KRG_ALERT_WEBHOOK:-}" ]; then
  curl -fsS -m 20 -H "Content-Type: application/json" --data-binary @"$STATE/alert.json" "$MINES_KRG_ALERT_WEBHOOK" >/dev/null \
    && echo "  alert posted" || echo "  alert post failed"
fi
