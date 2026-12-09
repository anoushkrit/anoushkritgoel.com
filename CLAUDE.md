# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Personal portfolio and blog for anoushkritgoel.com: Next.js 16 (App Router, React 19, Tailwind v4, shadcn/ui), deployed to Cloudflare Workers through OpenNext. It started from the dillionverma/portfolio template, so the README still describes that template (Vercel, `src/data/resume.tsx` as the only config); the notes below supersede it.

## Commands

Package manager is pnpm (`pnpm-workspace.yaml` allow-lists native builds for esbuild, sharp, workerd).

```bash
pnpm install
pnpm dev              # local dev server
pnpm build            # next build; also generates .content-collections/
pnpm lint             # eslint (flat config in eslint.config.mjs)
npx tsc --noEmit      # type check; run after a build so content-collections types exist
pnpm preview          # OpenNext build + run in the local Workers runtime (wrangler)
pnpm deploy           # OpenNext build + deploy to Cloudflare (live site; needs Cloudflare auth)
```

There is no test suite. Verify changes with `pnpm build` (it prerenders every page) and `pnpm lint`. `pnpm lint` currently fails on `main` with two pre-existing `react/no-unescaped-entities` errors in `src/components/section/projects-section.tsx`.

## Deployment

- `wrangler.jsonc` defines the Worker `personal-website-anoushkritgoel`, serving `.open-next/worker.js` with static assets from `.open-next/assets`, bound to the custom domains `anoushkritgoel.com` and `www.anoushkritgoel.com`.
- `open-next.config.ts` uses the default OpenNext Cloudflare config (no incremental cache binding), so ISR/revalidate will not persist. Keep pages static (`generateStaticParams`) where possible.
- The three `opengraph-image.tsx` routes use `runtime = "edge"`; `/blog` is dynamic (pagination via search params).
- Security headers are set in `next.config.mjs`. `withContentCollections` must stay the outermost wrapper there.

## Architecture

**Two data sources drive almost all content; there is no CMS or database.**

- `src/data/resume.tsx` exports `DATA` (profile, contact/social links, work entries, education, awards, etc.) and `ALL_PROJECTS_DETAILS` (every paper/project with slug, links, bibtex, highlights) plus `getWorkBySlug`, `getProjectBySlug`, `getProjectsByWorkSlug`. It feeds the `/details`, `/work/[slug]` and `/projects/[slug]` pages, `sitemap.ts`, OG images, the site header, and the JSON-LD `Person` schema in `src/app/layout.tsx`.
- `src/data/home.ts` holds the content for the one-page homepage (`FACETS`, `PAPERS`, `PROJECTS`, `ROLES`, `EXTRA_PROJECT_PAGES`), rendered by the client component `src/components/home/one-page.tsx` with its own stylesheet `one-page.css` (prefix `op-`). Its header comment states the conventions: facts must match `resume.tsx`, `[bracketed]` text is a placeholder for the owner, and a `media`/`photos` entry starting with `/` is an image under `public/`, anything else renders as a placeholder caption.
- Cross-links between the two are by slug: a `slug` on a `home.ts` paper/project, a `ROLES[].slug`, or an `EXTRA_PROJECT_PAGES` value must exist in `ALL_PROJECTS_DETAILS` / `DATA.work`, or the "Full write-up" link 404s.
- When a fact changes (title, venue, DOI, role), update every place it appears: `resume.tsx`, `home.ts`, the JSON-LD in `layout.tsx`, and the AI-crawler summaries `public/llms.txt` and `public/llms-full.txt`.

**Routing.** `src/app/page.tsx` is the one-page home (no shared layout). Everything else lives in the `(classic)` route group, whose layout adds `SiteHeader` and a centered container: `/blog`, `/blog/[slug]`, `/details` (the long-form resume built from `src/components/section/*`), `/projects/[slug]`, `/work/[slug]`. The site is forced to light theme in the root layout.

**Blog.** Posts are `.mdx` files in `content/`, compiled by content-collections (`content-collections.ts`, zod schema: `title`, `publishedAt`, `summary` required; `updatedAt`, `author`, `image` optional) and imported as `allPosts` from `content-collections` (path alias to `.content-collections/generated`). MDX uses remark-gfm plus `src/lib/remark-code-meta.ts`, which copies a code fence's meta string (e.g. `title="..."`) to `data-meta`/`data-title` for `src/components/mdx/code-block.tsx`. MDX component mapping is in `src/mdx-components.tsx`. The seven posts currently in `content/` are template placeholders (author "John Doe").

**Assets.** Project figures in `public/projects/*.webp` are taken from the sibling repo `anoushkrit/all-projects` (one folder per project with a README and images); captions in `home.ts` follow those READMEs. `@/*` maps to `src/*`.
