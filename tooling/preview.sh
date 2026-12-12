#!/usr/bin/env bash
# One public Next server, one loopback-only catalog API. No staff endpoint.
set -euo pipefail
export AMERISATSU_PREVIEW=1 AMERISATSU_DB=:memory: NEXT_TELEMETRY_DISABLED=1
PORT=8787 HOST=127.0.0.1 bun apps/api/index.mjs &
api=$!
(cd apps/web && exec node ../../node_modules/next/dist/bin/next start -H 0.0.0.0 -p "${PORT:-3000}") &
web=$!
trap 'kill "$web" "$api" 2>/dev/null || true' EXIT
wait -n "$web" "$api"
