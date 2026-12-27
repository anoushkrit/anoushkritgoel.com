"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { search } from "@/lib/search.mjs";
import type { Passage } from "@/lib/ask-index";

const EXAMPLES = ["How do you segment white matter tracts?", "What did you build at Tensr.AI?", "Which work uses point clouds?"];

export function AskSearch() {
  const [question, setQuestion] = useState("");
  const [results, setResults] = useState<Passage[] | null>(null);
  const [answer, setAnswer] = useState("");
  const [status, setStatus] = useState("");
  const index = useRef<Passage[] | null>(null);
  const latest = useRef(0);

  async function ask(text: string) {
    const q = text.trim();
    if (q.length < 3) return;
    const id = ++latest.current;
    setQuestion(q);
    setAnswer("");
    setResults(null);
    setStatus("Searching…");
    try {
      index.current ??= (await (await fetch("/ask-index.json")).json()) as Passage[];
    } catch {
      setStatus("Search could not load. Try again.");
      return;
    }
    const found = search(index.current, q) as Passage[];
    if (id !== latest.current) return;
    setResults(found);
    if (!found.length) {
      setStatus("Nothing in my work matches that. Try other words.");
      return;
    }
    setStatus("Writing an answer…");
    let written = "";
    let note = "No written answer right now. The passages below are the closest matches.";
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      // Under `next dev` there is no Worker, so no answer endpoint.
      const body = (await response.json()) as { answer?: string; note?: string };
      written = body.answer ?? "";
      note = body.note ?? note;
    } catch {}
    if (id !== latest.current) return;
    setAnswer(written);
    setStatus(written ? "" : note);
  }

  return (
    <div className="space-y-6">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
      >
        <input
          aria-label="Your question"
          className="min-w-0 flex-1 rounded-lg border bg-card px-3 py-2"
          maxLength={300}
          placeholder="Ask about a paper, project or role"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-primary-foreground">
          Ask
        </button>
      </form>

      {results === null && !status && (
        <ul className="flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <li key={example}>
              <button type="button" className="rounded-full border px-3 py-1 text-sm" onClick={() => ask(example)}>
                {example}
              </button>
            </li>
          ))}
        </ul>
      )}

      <p role="status" className="text-sm text-muted-foreground">
        {status}
      </p>

      {answer && <p className="whitespace-pre-wrap rounded-lg border bg-card p-4">{answer}</p>}

      {!!results?.length && (
        <ol className="space-y-3" data-testid="sources">
          {results.map((r, i) => (
            <li key={`${r.url}-${i}`} className="rounded-lg border p-4">
              <Link href={r.url} className="font-medium text-primary underline">
                [{i + 1}] {r.title}
              </Link>
              <p className="mt-1 break-words text-sm text-muted-foreground">
                {r.text.length > 240 ? `${r.text.slice(0, 240)}…` : r.text}
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
