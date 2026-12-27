# anoushkritgoel.com

![Visits to anoushkritgoel.com](https://anoushkritgoel.com/api/visits.svg)

Source of [anoushkritgoel.com](https://anoushkritgoel.com), the portfolio of Anoushkrit Goel: research on 3D vision and medical AI, publications, projects and experience.

Built with Next.js 16 (App Router), React 19 and Tailwind CSS 4, and deployed to Cloudflare Workers with [OpenNext](https://opennext.js.org/cloudflare).

![A tour of the homepage: publications and projects](docs/site.gif)

## Pages

| Route | What it shows |
|---|---|
| `/` | One-page overview: publications, projects, experience and education |
| `/details` | Full profile |
| `/projects/[slug]` | Write-up of a paper or project |
| `/work/[slug]` | A role and the projects built in it |
| `/blog` | Posts written in MDX |

## Getting started

You need Node 22 and [pnpm](https://pnpm.io).

```bash
git clone --recurse-submodules https://github.com/anoushkrit/anoushkritgoel.com
cd anoushkritgoel.com
pnpm install
pnpm dev
```

The site runs at http://localhost:3000.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Development server |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | Type check (run after `dev` or `build`, which generate the blog content types) |
| `pnpm run check` | Lint, build, type check and Playwright tests |
| `pnpm preview` | Build and run on the local Workers runtime |
| `pnpm run deploy` | Build and deploy to Cloudflare (needs access to the account) |
| `pnpm run release` | All checks, deploy, then check the live site |

## Editing content

| To change | Edit |
|---|---|
| Homepage papers, projects and roles | `src/data/home.ts` |
| Profile, detail pages, sitemap and metadata | `src/data/resume.tsx` |
| Blog posts | `content/*.mdx` |
| Summaries for LLM crawlers | `public/llms.txt`, `public/llms-full.txt` |

The same fact can appear in more than one of these, so update each of them together.

Source material for projects (write-ups and figures) is in [all-projects](https://github.com/anoushkrit/all-projects), included as a submodule in `all-projects/`.

## Credits and licence

Started from [dillionverma/portfolio](https://github.com/dillionverma/portfolio), with [shadcn/ui](https://ui.shadcn.com/) and [Magic UI](https://magicui.design/) components. The code is under the [MIT licence](LICENSE).
