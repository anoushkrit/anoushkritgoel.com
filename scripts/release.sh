#!/usr/bin/env bash
# Every check, then deploy, then check the live site. Run with `pnpm run release`.
# Stops at the first failure.
set -euo pipefail
cd "$(dirname "$0")/.."

[ "$(git branch --show-current)" = main ] || { echo "Release from main." >&2; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "Commit or stash your changes first." >&2; exit 1; }
git pull --ff-only
git submodule update --init

echo "== 1/4 lint, build, type check, tests"
pnpm run check

echo "== 2/4 tests on the Workers runtime"
log=$(mktemp)
# Own process group, so stopping it also stops wrangler's children.
setsid pnpm preview >"$log" 2>&1 &
preview=$!
stop_preview() { kill -- "-$preview" 2>/dev/null || true; }
trap stop_preview EXIT
timeout 300 bash -c 'until curl -sf -o /dev/null http://localhost:8787/; do sleep 2; done' \
  || { tail -30 "$log" >&2; exit 1; }
BASE_URL=http://localhost:8787 pnpm test:e2e
stop_preview

echo "== 3/4 deploy"
pnpm run deploy

echo "== 4/4 live site"
# A new version takes a minute or two to reach every location; testing at once gives false failures.
sleep 90
BASE_URL=https://anoushkritgoel.com pnpm test:e2e
node .claude/skills/deploy-website/screenshot.mjs https://anoushkritgoel.com test-results/shots
echo "Released. Look at the screenshots in test-results/shots/."
