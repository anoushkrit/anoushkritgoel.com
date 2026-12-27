---
name: deploy-website
description: Build, run, test, screenshot and deploy anoushkritgoel.com to Cloudflare Workers, then verify the live site. Use when asked to deploy, publish, release or update the website, to run its checks or Playwright tests, or to preview a change.
---

# Deploy anoushkritgoel.com

All paths and commands are from the repo root. The harness is the Playwright suite in `e2e/` (run against any URL through `BASE_URL`) plus `screenshot.mjs` in this folder.

Deploying changes a public site. Deploy only when the user asked for it, from an up-to-date `main`.

## Release (all checks, then deploy)

```bash
pnpm run release     # scripts/release.sh, from a clean, up-to-date main
```

It runs `check`, the Playwright suite on the Workers preview, the deploy, then the suite and screenshots against the live site, and stops at the first failure. The sections below are the same steps one at a time, for when one fails or when only testing a change.

## Setup

```bash
export PATH=$HOME/miniforge3/envs/ally/bin:$PATH   # Node 22; not on PATH by default on this machine
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
```

## 1. Check

```bash
pnpm run check      # lint, next build, tsc, Playwright against `next start`
```

## 2. Preview on the Workers runtime

Required before every deploy: `next start` passes on things that fail on Cloudflare.

```bash
pnpm preview        # run in the background; serves http://localhost:8787
```

```bash
timeout 300 bash -c 'until curl -sf -o /dev/null http://localhost:8787/; do sleep 2; done'
BASE_URL=http://localhost:8787 pnpm test:e2e
node .claude/skills/deploy-website/screenshot.mjs http://localhost:8787 test-results/shots
```

Open the screenshots and look at them. `test:e2e` empties `test-results/`, so take them after the tests. Stop the preview task afterwards.

## 3. Deploy

The credential is `CLOUDFLARE_API_TOKEN`, a scoped token encrypted in this repo's `.env`. Check it first:

```bash
dotenvx run -f .env --quiet -- sh -c 'curl -sS https://api.cloudflare.com/client/v4/user/tokens/verify -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN"'
```

If it is not `active`, stop and ask the user to set a new one **in their own terminal** (never in the chat), made from the "Edit Cloudflare Workers" template: ` dotenvx set CLOUDFLARE_API_TOKEN "<token>" -f .env`.

```bash
git switch main && git pull --ff-only
pnpm run deploy          # scripts/deploy.sh
```

Always deploy through `pnpm run deploy`. A direct `opennextjs-cloudflare build` with `.env` present copies its values into the Worker bundle; the script hides `.env` during the build and refuses to upload if the token is in the output. If it is interrupted and `.env` is gone, rename `.env.hidden-during-build` back. `pnpm deploy` (without `run`) is a pnpm built-in.

To roll back, run `wrangler deployments list` for the version IDs, then `wrangler rollback <version-id>`, with the token loaded.

## 4. Verify the live site

```bash
BASE_URL=https://anoushkritgoel.com pnpm test:e2e
node .claude/skills/deploy-website/screenshot.mjs https://anoushkritgoel.com test-results/shots
```

Pages carry `s-maxage=31536000`. If a page still shows old content, say so; the user can purge the cache in the Cloudflare dashboard.

## What the checks cover

Every sitemap page (status, title, `h1`, no sideways scroll, no script errors) on desktop and mobile; internal links and images; homepage tabs, filters and cards; Scholar ID format; security headers; crawler files, preview image, one blog post and the 404. Unfilled `[placeholders]` and third-party failures print warnings without failing.

## Visit counter

`worker.js` counts visits in the `VisitCounter` Durable Object; the README badge is `/api/visits.svg`. `components/visit-beacon.tsx` sends one visit per browser per day and skips automated browsers, so the checks do not inflate it. A release that changed a Durable Object migration cannot be rolled back past it.

## Gotchas

- `open-next.config.ts` needs the static-assets incremental cache: without it every blog post is a 500, because Workers forbids evaluating the compiled MDX.
- Do not add `export const runtime = "edge"`; it made `/opengraph-image` return 500.
- `wrangler.jsonc` needs `"keep_names": false`, or every page throws `e is not defined` from the theme script.
- Google's favicon service has no icon for some company domains (404 in the console).
