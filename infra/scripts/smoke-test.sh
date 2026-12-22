#!/usr/bin/env bash
#
# Check that the live site and API answer with the expected content.
#
# Run after every deploy (.github/workflows/deploy.yml) and every hour
# (.github/workflows/uptime.yml). Read-only: plain GET requests.
#
# Configuration (override via environment):
#   SITE_URL  public origin (default https://marcomanduca.dev)
#
# Usage:
#   ./infra/scripts/smoke-test.sh

set -euo pipefail

SITE_URL="${SITE_URL:-https://marcomanduca.dev}"

# check <path> <text>: the page answers 2xx and contains the text. Retries ride
# out a cold start or a brief network problem (about a minute in total).
check() {
  local path="$1" text="$2" body
  if ! body="$(curl -fsS --max-time 20 --retry 5 --retry-delay 10 --retry-all-errors \
    "${SITE_URL}${path}")"; then
    echo "ERROR: ${path} does not answer." >&2
    exit 1
  fi
  if ! grep -qF -- "${text}" <<< "${body}"; then
    echo "ERROR: ${path} does not contain ${text}" >&2
    exit 1
  fi
  echo "OK ${path}"
}

check /api/v1/health '"status":"ok"'
check /api/v1/projects '"slug"' # reads DynamoDB, unlike the health check
check / '<html lang="en"'
check /it '<html lang="it"'
check /sitemap.xml 'hreflang="it"'
check /llms.txt '/about-me.md'
