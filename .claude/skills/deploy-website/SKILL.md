---
name: deploy-website
description: Build, run, test, screenshot and deploy anoushkritgoel.com to Cloudflare Workers, then verify the live site. Use when asked to deploy, publish, release or update the website, to run its checks or Playwright tests, or to preview a change.
---

# Deploy anoushkritgoel.com

All paths and commands are from the repo root. The harness is the Playwright suite in `e2e/` (run against any URL through `BASE_URL`) plus `screenshot.mjs` in this folder.

Deploying changes a public site. Deploy only when the user asked for it, from an up-to-date `main`.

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

Wrangler needs Cloudflare credentials. Check with `pnpm exec wrangler whoami`; with a token kept in the encrypted env file, check `dotenvx get CLOUDFLARE_API_TOKEN -f ~/Github/.env --mask`. If neither works, stop and ask the user to do one of these **in their own terminal** (never paste a token into the chat):

- ` dotenvx set CLOUDFLARE_API_TOKEN "<token>" -f ~/Github/.env` (token from the "Edit Cloudflare Workers" template)
- `pnpm exec wrangler login` (browser sign-in; over SSH, forward port 8976 first)

```bash
git switch main && git pull --ff-only
dotenvx run -f ~/Github/.env -- pnpm run deploy    # or plain `pnpm run deploy` after `wrangler login`
```

`pnpm run deploy`, not `pnpm deploy` (a pnpm built-in). The deploy step has not yet been run from this skill; correct this section after the first successful one.

## 4. Verify the live site

```bash
BASE_URL=https://anoushkritgoel.com pnpm test:e2e
node .claude/skills/deploy-website/screenshot.mjs https://anoushkritgoel.com test-results/shots
```

Pages carry `s-maxage=31536000`. If a page still shows old content, say so; the user can purge the cache in the Cloudflare dashboard.

## What the checks cover

Every sitemap page (status, title, `h1`, no sideways scroll, no script errors) on desktop and mobile; internal links and images; homepage tabs, filters and cards; Scholar ID format; security headers; crawler files, preview image, one blog post and the 404. Unfilled `[placeholders]` and third-party failures print warnings without failing.

## Gotchas

- `open-next.config.ts` needs the static-assets incremental cache: without it every blog post is a 500, because Workers forbids evaluating the compiled MDX.
- Do not add `export const runtime = "edge"`; it made `/opengraph-image` return 500.
- `wrangler.jsonc` needs `"keep_names": false`, or every page throws `e is not defined` from the theme script.
- Google's favicon service has no icon for some company domains (404 in the console).
