// Passages for "ask about my work". Public material only. Read at build time (see app/ask-index.json).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { FACETS, PAPERS, PROJECTS, ROLES } from "@/data/home";
import { ALL_PROJECTS_DETAILS, DATA } from "@/data/resume";

export type Passage = { title: string; url: string; text: string };

const REPO = "https://github.com/anoushkrit/all-projects";
const key = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

function pageFor(name: string): string {
  const match = ALL_PROJECTS_DETAILS.find((p) => key(p.slug) === key(name) || key(p.title) === key(name));
  return match ? `/projects/${match.slug}` : REPO;
}

/** Markdown to plain text, without images, code (BibTeX) or raw links. */
function plain(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[#>*_`|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Groups paragraphs into passages of about 900 characters. */
function chunks(markdown: string): string[] {
  const out: string[] = [];
  let current = "";
  for (const paragraph of markdown.replace(/```[\s\S]*?```/g, "").split(/\n\s*\n/).map(plain).filter(Boolean)) {
    if (current && current.length + paragraph.length > 900) {
      out.push(current);
      current = "";
    }
    current = `${current} ${paragraph}`.trim();
  }
  if (current) out.push(current);
  return out.filter((c) => c.length > 60);
}

function writeUps(): Passage[] {
  const root = join(process.cwd(), "all-projects");
  if (!existsSync(join(root, "README.md"))) {
    throw new Error("all-projects/ is empty. Run: git submodule update --init");
  }
  const folders = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith("."));
  const perProject = folders.flatMap((dir) => {
    const file = join(root, dir.name, "README.md");
    if (!existsSync(file)) return [];
    return chunks(readFileSync(file, "utf8")).map((text) => ({ title: dir.name, url: pageFor(dir.name), text }));
  });
  // The top README is a table with one project per row.
  const rows = readFileSync(join(root, "README.md"), "utf8")
    .split("\n")
    .filter((line) => line.startsWith("|") && !/^\|\s*(Project\s*\||-)/.test(line))
    .map((line) => {
      const name = plain(line.split("|")[1]).split(" ").slice(0, key(line).startsWith("teresaband") ? 2 : 1).join(" ");
      return { title: name, url: pageFor(name), text: plain(line) };
    });
  return [...perProject, ...rows];
}

export function buildIndex(): Passage[] {
  const research = FACETS.find((f) => f.id === "researcher")!;
  return [
    {
      title: "Research interests",
      url: "/#about",
      text: `${research.statement} ${research.points.join(". ")}. Looking for PhD positions in 3D vision and medical AI.`,
    },
    ...PAPERS.map((p) => ({
      title: p.short,
      url: p.slug ? `/projects/${p.slug}` : "/#research",
      text: `Paper (${p.venue}): ${p.title}. Authors: ${p.authors.join(", ")}. ${p.desc} ${p.points.join(". ")}`,
    })),
    ...PROJECTS.map((p) => ({
      title: p.title,
      url: p.slug ? `/projects/${p.slug}` : "/#projects",
      text: `${p.org}, ${p.when}. ${p.desc} ${p.points.join(". ")}`,
    })),
    ...ROLES.map((r) => ({
      title: `${r.org}: ${r.role}`,
      url: `/work/${r.slug}`,
      text: `${r.role} at ${r.org}, ${r.when}, ${r.place}. ${r.summary} ${r.bullets.join(". ")}`,
    })),
    ...ALL_PROJECTS_DETAILS.map((p) => ({
      title: p.title,
      url: `/projects/${p.slug}`,
      text: `${p.subtitle}. ${p.organization}, ${p.dates}. ${p.shortDescription} ${p.highlights.join(" ")} ${p.results ?? ""} Technologies: ${p.technologies.join(", ")}.`,
    })),
    ...DATA.work.map((w) => ({
      title: `${w.company}: ${w.title}`,
      url: `/work/${w.slug}`,
      text: `${w.title} at ${w.company}, ${w.start} to ${w.end}. ${w.bullets.join(" ")}`,
    })),
    ...writeUps(),
  ];
}
