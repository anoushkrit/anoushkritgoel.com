#!/usr/bin/env bash
# The site on the local Workers runtime, without a Cloudflare login.
# The Workers AI binding only runs on Cloudflare and makes wrangler ask for a login, so it is left out:
# /ask then shows the matching passages without a written answer.
set -euo pipefail
cd "$(dirname "$0")/.."
sed '/^ *"ai": /d' wrangler.jsonc > wrangler.preview.jsonc
opennextjs-cloudflare build
opennextjs-cloudflare preview -c wrangler.preview.jsonc
