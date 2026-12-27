#!/usr/bin/env bash
# Build and deploy to Cloudflare. Run with `pnpm run deploy`.
#
# Next.js and OpenNext copy values from .env into the Worker bundle, so the build must
# not see .env. The Cloudflare token is given to the upload step only.
set -euo pipefail
cd "$(dirname "$0")/.."

hidden=.env.hidden-during-build   # matches `.env.*` in .gitignore
[ -f .env ] || { echo "No .env with CLOUDFLARE_API_TOKEN in $PWD" >&2; exit 1; }

restore() { if [ -f "$hidden" ]; then mv "$hidden" .env; fi; }
trap restore EXIT
mv .env "$hidden"
rm -rf .open-next .next
unset CLOUDFLARE_API_KEY CLOUDFLARE_API_TOKEN
opennextjs-cloudflare build
restore

# The scoped token is used; a Global API Key that may also be in .env is dropped.
dotenvx run -f .env --quiet -- sh -c '
  if [ -z "$CLOUDFLARE_API_TOKEN" ] || grep -rqF -- "$CLOUDFLARE_API_TOKEN" .open-next; then
    echo "Refusing to deploy: the token is missing or present in the build output." >&2
    exit 1
  fi
  unset CLOUDFLARE_API_KEY CLOUDFLARE_EMAIL
  opennextjs-cloudflare deploy
'
