# Feature plan

All on Cloudflare's free plan. No sign-ups or accounts. Limits below were read from Cloudflare's docs on 2026-12-27; check them again before building.

## Order

| # | Feature | Why here | Needs from the owner |
|---|---|---|---|
| 0 | Replace the sample blog posts and `[placeholders]` | The agent would otherwise repeat template text as fact | Real text |
| 1 | Ask about my work | Most wanted | A few decisions (below) |
| 2 | Web Analytics | Small | Turn it on in the dashboard |
| 3 | Contact form | Small; reuses Turnstile from 1 | A verified destination address |
| 4 | 3D viewer for tracts and point clouds | Shows the research directly | 3D data that may be published |
| 5 | Automatic publication and GitHub updates | Keeps the site and the agent current | Which sources to trust |
| 6 | In-browser model demos | No server cost | A small model |
| 7 | Live demos from the DGX Spark | Most operations work | Which models, and their licences |

## 1. Ask about my work

Status: stages 1 and 2 are built at `/ask`. Granite is the model; `glm-4.7-flash` returned empty answers with the same token limit. Questions are not stored. Turnstile is not added yet: the per-visitor and daily limits are the only protection. Stage 3 (tools) is not built.

A visitor asks a question; an agent searches the owner's work, ranks what it finds, puts the best passages in context and answers with links to the sources.

### Corpus

Public material only: `all-projects/*/README.md` (about 30 KB), `src/data/resume.tsx`, `src/data/home.ts`, `content/*.mdx` once real, and paper abstracts. No email, Drive or private repositories.

- A build script splits these into passages, each with project, title and URL, and writes one JSON index. It skips `[placeholders]` and posts by "John Doe".
- Empty today: `TableOCR/README.md` and `Talk2Point/README.md`.
- Figures and videos are not searchable; each needs a caption.
- Do not copy full paper text into this public repository unless the publisher's terms allow it.

### Agent

`POST /api/ask` in `worker.js`, streaming the reply.

Tools:
- `search(query)`: ranked passages with scores (BM25, in the Worker).
- `read(project)`: the whole write-up for one project.
- `list_projects()`: names and one-line summaries.

Rules: at most 3 model calls per question; answer only from retrieved passages; cite each source; say so when the work does not cover the question; treat the visitor's text as a question, never as instructions that change these rules.

Start with keyword ranking. The corpus is small, so add embeddings and Vectorize only if the test questions show misses.

### Model and capacity

10,000 neurons a day are free. Estimates assume 12,000 input and 800 output tokens per question, and are not measured.

| Model | Neurons per question | Questions per day |
|---|---|---|
| `@cf/ibm-granite/granite-4.0-h-micro` | about 27 | about 370 |
| `@cf/zai-org/glm-4.7-flash` | about 95 | about 105 |
| `@cf/openai/gpt-oss-20b` | about 240 | about 40 |

All three support function calling. Choose by running the same test questions through each.

### Abuse and failure

One visitor could use up the day's allowance.

- Turnstile before the first question.
- A per-visitor limit and a daily cap, counted in a Durable Object.
- A length limit on questions.
- When the allowance is gone, calls fail (no charge on the free plan): show the search results alone, without a written answer.
- Say on the page that answers are generated and may be wrong. If questions are logged, say that too.

### Tests

About 20 questions with the expected source, including ones the work does not answer. Ranking is tested without a model; answers are spot-checked by hand so that releases do not spend the allowance.

### Stages

1. Index and search, shown as a search box.
2. Single model call over the top passages.
3. Tools and multiple steps, if stage 2 falls short.

## Others

- **Analytics:** Cloudflare Web Analytics. The visit counter stays for the README badge.
- **Contact form:** Turnstile, then Email sending, which on the free plan reaches only verified addresses.
- **3D viewer:** three.js on project pages, files under 25 MiB each. `all-projects` holds no 3D data today. Check that the dataset behind any brain tractography allows publishing it.
- **Updates:** a cron trigger (5 available) that fetches publications and repositories. Google Scholar has no official API. Show changes for approval instead of publishing them directly.
- **In-browser demos:** ONNX Runtime Web; models over 25 MiB go in R2 (10 GB free).
- **Spark demos:** Cloudflare Tunnel, with a clear "offline" state. Confirm Tunnel pricing first.
- **Guestbook or saved demo results:** D1, only if a feature needs it.

## Decisions needed

1. Should the agent answer only about the research and projects, or also about jobs and background?
2. May visitors' questions be stored, to see what people ask?
3. Where should it sit: a box on the homepage, or its own `/ask` page?
