# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Personal academic portfolio at anoushkritgoel.com, aimed at PhD applications: Next.js 16 (App Router), React 19, Tailwind 4, deployed to **Cloudflare Workers** through OpenNext. It started from the [dillionverma/portfolio](https://github.com/dillionverma/portfolio) template.

## Accounts

- **GitHub:** the personal account `anoushkrit`, committing as `anoushkrit <anoushkritgoel@gmail.com>` (set in this repo's local git config). Never use the work GitHub account or identity here.
- **Claude:** work in this repo with the Claude account `anoushkrit@attentive.ai`. This applies to Claude only, not to git or GitHub. If the session is on another account, tell the user; don't switch accounts yourself.

## Secrets

This repo has its own dotenvx files. The Cloudflare credential is `CLOUDFLARE_API_TOKEN` in the repo's `.env`, not in `~/Github/.env`. Deploy only with `pnpm run deploy`: Next.js and OpenNext copy `.env` values into the Worker bundle, and `scripts/deploy.sh` prevents that.

- **`.env` may be committed and pushed**, but only while every value in it is encrypted. It is git-ignored, so add it with `git add -f .env`, after checking it holds no plaintext value. The repository is public.
- **Never commit or push `.env.keys`**, the private key that decrypts `.env`. Never read, print or copy it either.

## Learned the hard way

- A build with `.env` present copies its values into the Worker bundle. It nearly uploaded a Cloudflare Global API Key. Never run a bare OpenNext build and deploy; use `pnpm run deploy` or `pnpm run release`.
- `next start` passing says little about Cloudflare: blog posts, the preview image and the theme script all broke only on Workers. Test on `pnpm preview` too.
- Use the scoped `CLOUDFLARE_API_TOKEN`, not a Global API Key.

## Commands

```bash
pnpm install
pnpm dev            # next dev
pnpm build          # next build
pnpm lint           # eslint (lint:fix to autofix)
pnpm typecheck
pnpm test:e2e       # Playwright; serves the last build, or set BASE_URL
pnpm run check      # lint, build, typecheck, test:e2e
pnpm preview        # OpenNext build, served by the local Workers runtime
pnpm run deploy     # OpenNext build + deploy to the live domain
pnpm run release    # every check, deploy, then live checks
```

- Use `pnpm run deploy`. Bare `pnpm deploy` is a pnpm built-in and does not run the script.
- Deploying, previewing and live checks: use the `deploy-website` skill. There is no CI, so those checks only run when someone runs them.
- One test: `pnpm test:e2e -g "facet tabs"`.
- Run `tsc` after `dev` or `build`: the `content-collections` import resolves to `.content-collections/generated`, which only those create. On a fresh clone it reports errors in the blog pages.
- On this machine Node is not on `PATH`; `conda activate ally` provides Node 22.

## Architecture

`worker.js` is the Worker entry: it serves the visit counter (`/api/visit`, `/api/visits.svg`, a Durable Object) and passes everything else to OpenNext. The counter does not exist under `next dev` or `next start`.

### Ask about my work (`/ask`)

`src/lib/ask-index.ts` builds passages at build time from `home.ts`, `resume.tsx` and the `all-projects/` write-ups (the build fails if the submodule is missing), served as `/ask-index.json`. `src/lib/search.mjs` ranks them in the browser. `ask.js` (`POST /api/ask`) ranks again and has Workers AI write a short answer, capped per visitor and per day by a Durable Object. Blog posts are not indexed: they are still template samples.

Only public material goes into the index. `pnpm preview` leaves out the AI binding, so answers need a deploy, or `wrangler dev` with a Cloudflare token. After changing the prompt or model, ask it for something off-topic and for something the sources don't cover.

### Two page families

- `/` is a single client component, `src/components/home/one-page.tsx`: facet tabs, and list-plus-pane views for publications, projects and roles. It is styled with plain CSS (`op-*` classes in `one-page.css`), not Tailwind.
- `src/app/(classic)/` holds `/details`, `/blog`, `/projects/[slug]` and `/work/[slug]`, styled with Tailwind and the tokens in `globals.css`.

`SiteHeader` is shared by both and imports `one-page.css`.

### Content lives in several places

- `src/data/resume.tsx`: `DATA` (profile, contact, work, education, awards) and `ALL_PROJECTS_DETAILS`. Drives the classic pages, the sitemap, metadata and the JSON-LD in `src/app/layout.tsx`.
- `src/data/home.ts`: the homepage's own copy of roles, papers and projects. It takes only name, email, social links and the PhD badge from `DATA`.
- `public/llms.txt` and `public/llms-full.txt`: hand-written summaries for LLM crawlers.
- `src/app/layout.tsx`: job title, employer, `alumniOf` and `knowsAbout` are hardcoded in the JSON-LD.

A change to a fact (paper, role, date, link) has to be made in each of these; nothing keeps them in step.

Links between them are by string:

- `slug` in `home.ts` must match a `slug` in `resume.tsx`, or the "Full write-up" and "More about this role" links 404.
- A role's `projects` names are matched against `PAPERS[].short`, then `PROJECTS[].title`, then `EXTRA_PROJECT_PAGES`; a name with no match renders as an unlinked chip.

### Homepage placeholders

In `home.ts`, strings in `[brackets]` are for the owner to fill in, and `media` / `photos` entries are captions until replaced by a path starting with `/` (an image under `public/`). Neither is shown: a facet whose statement is in brackets is hidden. Don't invent content for them. Figures in `public/projects/` come from the `anoushkrit/all-projects` repo, with captions following its READMEs. Publication details follow the published versions (DOI).

### Project material

`all-projects/` is a git submodule (`anoushkrit/all-projects`, public): one folder per project with a README and images, the source for showcasing work. Fetch it with `git submodule update --init`. The build reads only its READMEs (for `/ask`); copy a figure into `public/projects/` as `.webp` to show it (the originals are large). Change its contents in its own repo, then update the pointer here with `git submodule update --remote all-projects`.

### Styling constraints

- Three colours only: ink, paper and accent, plus shades of them. `globals.css` remaps every Tailwind hue (`rose`, `emerald`, `amber`, …) to the accent, so `text-rose-400` in the classic pages renders blue. The same palette is declared separately in `one-page.css`.
- Light theme only (`forcedTheme="light"`), so `dark:` variants never apply.

### Blog

`content/*.mdx` is compiled by content-collections (`content-collections.ts` defines the frontmatter schema), and the filename is the slug. MDX element overrides are in `src/mdx-components.tsx`. `withContentCollections` must stay the outermost wrapper in `next.config.mjs`.
